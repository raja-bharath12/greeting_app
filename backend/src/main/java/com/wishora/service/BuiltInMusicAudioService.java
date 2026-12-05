package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.entity.MusicTrack;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.MusicTrackRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

/**
 * Generates and caches pleasant polyphonic instrumental background tracks locally
 * so built-in Wishora music tracks play reliably without external CDN hotlink failures.
 */
@Service
public class BuiltInMusicAudioService {

    private static final Logger log = LoggerFactory.getLogger(BuiltInMusicAudioService.class);
    private static final int SAMPLE_RATE = 24000;
    private static final int LOOP_SECONDS = 16;
    private static final String CACHE_VERSION = "v1";

    public record CachedTrackAudio(Path file, String contentType) {}

    private record MoodScore(
            double[][] chordsHz,
            double[] melodyHz,
            double padBrightness,
            int notesPerBar
    ) {}

    private final MusicTrackRepository musicTrackRepository;
    private final WishoraProperties properties;
    private final ConcurrentHashMap<Long, Object> trackLocks = new ConcurrentHashMap<>();
    private volatile Boolean ffmpegChecked;

    public BuiltInMusicAudioService(MusicTrackRepository musicTrackRepository, WishoraProperties properties) {
        this.musicTrackRepository = musicTrackRepository;
        this.properties = properties;
    }

    public CachedTrackAudio getOrCreateTrackAudio(Long trackId) throws IOException {
        MusicTrack track = musicTrackRepository.findById(trackId)
                .orElseThrow(() -> new ResourceNotFoundException("Music track not found: " + trackId));
        return getOrCreateForTrack(track);
    }

    public Optional<StorageService.LoadedAsset> loadTrackAudioBytes(Long trackId, int maxBytes) {
        try {
            CachedTrackAudio audio = getOrCreateTrackAudio(trackId);
            long size = Files.size(audio.file());
            if (size > 0 && size <= maxBytes) {
                return Optional.of(new StorageService.LoadedAsset(Files.readAllBytes(audio.file()), audio.contentType()));
            }
        } catch (Exception ex) {
            log.warn("Unable to load built-in track {}: {}", trackId, ex.getMessage());
        }
        return Optional.empty();
    }

    private CachedTrackAudio getOrCreateForTrack(MusicTrack track) throws IOException {
        Path cacheDir = resolveCacheDir();
        Files.createDirectories(cacheDir);

        boolean useMp3 = hasFfmpeg();
        String baseName = "track-" + track.getId() + "-" + CACHE_VERSION;
        Path mp3Path = cacheDir.resolve(baseName + ".mp3");
        Path wavPath = cacheDir.resolve(baseName + ".wav");

        if (useMp3 && Files.isRegularFile(mp3Path) && Files.size(mp3Path) > 0) {
            return new CachedTrackAudio(mp3Path, "audio/mpeg");
        }
        if (!useMp3 && Files.isRegularFile(wavPath) && Files.size(wavPath) > 0) {
            return new CachedTrackAudio(wavPath, "audio/wav");
        }

        Object lock = trackLocks.computeIfAbsent(track.getId(), k -> new Object());
        synchronized (lock) {
            try {
                if (useMp3 && Files.isRegularFile(mp3Path) && Files.size(mp3Path) > 0) {
                    return new CachedTrackAudio(mp3Path, "audio/mpeg");
                }
                if (!useMp3 && Files.isRegularFile(wavPath) && Files.size(wavPath) > 0) {
                    return new CachedTrackAudio(wavPath, "audio/wav");
                }

                byte[] wavBytes = synthesizePolyphonicWav(track);
                if (useMp3) {
                    Path tmpWav = Files.createTempFile(cacheDir, "gen-", ".wav");
                    Path tmpMp3 = Files.createTempFile(cacheDir, "gen-", ".mp3");
                    try {
                        Files.write(tmpWav, wavBytes);
                        if (transcodeWavToMp3(tmpWav, tmpMp3) && Files.isRegularFile(tmpMp3) && Files.size(tmpMp3) > 0) {
                            Files.move(tmpMp3, mp3Path, StandardCopyOption.REPLACE_EXISTING);
                            return new CachedTrackAudio(mp3Path, "audio/mpeg");
                        }
                    } finally {
                        Files.deleteIfExists(tmpWav);
                        Files.deleteIfExists(tmpMp3);
                    }
                }

                Path tmpWav = Files.createTempFile(cacheDir, "gen-", ".wav");
                try {
                    Files.write(tmpWav, wavBytes);
                    Files.move(tmpWav, wavPath, StandardCopyOption.REPLACE_EXISTING);
                    return new CachedTrackAudio(wavPath, "audio/wav");
                } finally {
                    Files.deleteIfExists(tmpWav);
                }
            } finally {
                trackLocks.remove(track.getId(), lock);
            }
        }
    }

    private Path resolveCacheDir() {
        String localDir = properties.storage() != null && properties.storage().localDir() != null
                ? properties.storage().localDir() : "./storage";
        return Paths.get(localDir).toAbsolutePath().normalize().resolve("music-cache");
    }

    private boolean hasFfmpeg() {
        Boolean cached = ffmpegChecked;
        if (cached != null) {
            return cached;
        }
        try {
            Process p = new ProcessBuilder("ffmpeg", "-version").redirectErrorStream(true).start();
            boolean ok = p.waitFor(4, TimeUnit.SECONDS) && p.exitValue() == 0;
            ffmpegChecked = ok;
            return ok;
        } catch (Exception ex) {
            ffmpegChecked = false;
            return false;
        }
    }

    private boolean transcodeWavToMp3(Path wavPath, Path mp3Path) {
        try {
            Process p = new ProcessBuilder(
                    "ffmpeg", "-y",
                    "-i", wavPath.toAbsolutePath().toString(),
                    "-c:a", "libmp3lame",
                    "-b:a", "128k",
                    "-ar", String.valueOf(SAMPLE_RATE),
                    mp3Path.toAbsolutePath().toString()
            ).redirectErrorStream(true).start();
            return p.waitFor(20, TimeUnit.SECONDS) && p.exitValue() == 0;
        } catch (Exception ex) {
            log.warn("FFmpeg MP3 transcode skipped ({}), serving WAV directly", ex.getMessage());
            return false;
        }
    }

    private byte[] synthesizePolyphonicWav(MusicTrack track) throws IOException {
        MoodScore score = resolveMoodScore(track);
        int totalSamples = SAMPLE_RATE * LOOP_SECONDS;
        int numChords = score.chordsHz.length;
        double barSec = (double) LOOP_SECONDS / numChords;
        double stepSec = barSec / score.notesPerBar;

        ByteArrayOutputStream pcm = new ByteArrayOutputStream(totalSamples * 4 + 64);
        writeWavHeader(pcm, totalSamples, SAMPLE_RATE, 2, 16);

        double detune = 1.0 + ((track.getId() != null ? (track.getId() % 5) : 0) * 0.00015);
        int fadeSamples = SAMPLE_RATE / 4;

        for (int i = 0; i < totalSamples; i++) {
            double t = (double) i / SAMPLE_RATE;
            int barIdx = Math.min(numChords - 1, (int) (t / barSec));
            double barPos = t - (barIdx * barSec);
            double barNorm = barPos / barSec;

            // Smooth chord crossfade envelope within each 4-second bar
            double padEnv = Math.sin(Math.min(1.0, barNorm * 6.0) * (Math.PI / 2.0))
                    * Math.sin(Math.min(1.0, (1.0 - barNorm) * 6.0) * (Math.PI / 2.0));

            double leftPad = 0.0;
            double rightPad = 0.0;
            double[] chord = score.chordsHz[barIdx];

            // Warm sub-bass root note
            double rootHz = (chord[0] * 0.5) * detune;
            double bassWave = Math.sin(2.0 * Math.PI * rootHz * t) * 0.24 * padEnv;
            leftPad += bassWave;
            rightPad += bassWave;

            // Polyphonic stereo string/electric-piano pad
            for (int c = 0; c < chord.length; c++) {
                double fL = chord[c] * detune + (c % 2 == 0 ? 0.35 : -0.35);
                double fR = chord[c] * detune + (c % 2 == 0 ? -0.35 : 0.35);
                double toneL = Math.sin(2.0 * Math.PI * fL * t)
                        + score.padBrightness * 0.32 * Math.sin(4.0 * Math.PI * fL * t);
                double toneR = Math.sin(2.0 * Math.PI * fR * t)
                        + score.padBrightness * 0.32 * Math.sin(4.0 * Math.PI * fR * t);
                double pan = 0.72 + (c % 2 == 0 ? 0.14 : -0.14);
                leftPad += toneL * 0.11 * padEnv * pan;
                rightPad += toneR * 0.11 * padEnv * (1.44 - pan);
            }

            // Gentle plucked chime/piano arpeggio melody layered over the chord
            int noteStep = (int) (t / stepSec);
            double noteTime = t - (noteStep * stepSec);
            double melHz = score.melodyHz[noteStep % score.melodyHz.length] * detune;
            double attack = Math.min(1.0, noteTime / 0.015);
            double decay = Math.exp(-noteTime * 3.8);
            double melEnv = attack * decay;
            double bell = Math.sin(2.0 * Math.PI * melHz * t)
                    + 0.30 * Math.sin(4.0 * Math.PI * melHz * t)
                    + 0.10 * Math.sin(6.0 * Math.PI * melHz * t);

            // Slight stereo width between left & right on melody chime
            double melL = bell * 0.18 * melEnv * (noteStep % 2 == 0 ? 1.05 : 0.85);
            double melR = bell * 0.18 * melEnv * (noteStep % 2 == 0 ? 0.85 : 1.05);

            // Seamless loop boundary fade
            double loopEnv = 1.0;
            if (i < fadeSamples) {
                loopEnv = (double) i / fadeSamples;
            } else if (i > totalSamples - fadeSamples) {
                loopEnv = (double) (totalSamples - i) / fadeSamples;
            }

            double mixL = Math.tanh((leftPad + melL) * 1.15) * 0.78 * loopEnv;
            double mixR = Math.tanh((rightPad + melR) * 1.15) * 0.78 * loopEnv;

            writeLittleEndianShort(pcm, (short) Math.round(mixL * 32767.0));
            writeLittleEndianShort(pcm, (short) Math.round(mixR * 32767.0));
        }

        return pcm.toByteArray();
    }

    private MoodScore resolveMoodScore(MusicTrack track) {
        String key = ((track.getMood() != null ? track.getMood() : "") + " "
                + (track.getOccasionTag() != null ? track.getOccasionTag() : "") + " "
                + (track.getTitle() != null ? track.getTitle() : "")).toLowerCase();

        if (key.contains("romantic") || key.contains("love") || key.contains("wedding") || key.contains("majestic")) {
            // Fmaj7 - Dm7 - Bbmaj7 - C9 warmth
            return new MoodScore(
                    new double[][]{
                            {174.61, 220.00, 261.63, 329.63},
                            {146.83, 220.00, 261.63, 349.23},
                            {116.54, 174.61, 220.00, 293.66},
                            {130.81, 196.00, 233.08, 293.66}
                    },
                    new double[]{440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00, 440.00},
                    0.45,
                    4
            );
        }
        if (key.contains("festive") || key.contains("diwali") || key.contains("pongal")
                || key.contains("onam") || key.contains("eid") || key.contains("holi")) {
            // Luminous Lydian/Bhupali pentatonic celebration (C-D-E-G-A)
            return new MoodScore(
                    new double[][]{
                            {130.81, 196.00, 261.63, 329.63},
                            {146.83, 220.00, 293.66, 392.00},
                            {164.81, 246.94, 329.63, 392.00},
                            {196.00, 261.63, 329.63, 392.00}
                    },
                    new double[]{523.25, 587.33, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33},
                    0.65,
                    6
            );
        }
        if (key.contains("gentle") || key.contains("warm") || key.contains("serene")
                || key.contains("christmas") || key.contains("baby") || key.contains("calm")) {
            // Music-box Gmaj - Em7 - Cmaj7 - D6 lullaby
            return new MoodScore(
                    new double[][]{
                            {196.00, 246.94, 293.66, 392.00},
                            {164.81, 246.94, 293.66, 392.00},
                            {130.81, 196.00, 246.94, 329.63},
                            {146.83, 220.00, 293.66, 369.99}
                    },
                    new double[]{587.33, 783.99, 659.25, 587.33, 493.88, 523.25, 587.33, 659.25},
                    0.35,
                    4
            );
        }
        if (key.contains("emotional") || key.contains("nostalgic") || key.contains("friendship") || key.contains("miss")) {
            // Acoustic Dmaj7 - Aadd9 - Bm7 - Gmaj7
            return new MoodScore(
                    new double[][]{
                            {146.83, 220.00, 277.18, 369.99},
                            {110.00, 220.00, 277.18, 329.63},
                            {123.47, 220.00, 293.66, 369.99},
                            {196.00, 246.94, 293.66, 369.99}
                    },
                    new double[]{587.33, 554.37, 440.00, 493.88, 587.33, 739.99, 659.25, 587.33},
                    0.42,
                    4
            );
        }
        // Default Joyful / Birthday / Inspirational: C - G/B - Am7 - Fmaj7
        return new MoodScore(
                new double[][]{
                        {130.81, 196.00, 261.63, 329.63},
                        {123.47, 196.00, 246.94, 293.66},
                        {110.00, 196.00, 261.63, 329.63},
                        {174.61, 220.00, 261.63, 349.23}
                },
                new double[]{523.25, 659.25, 783.99, 987.77, 880.00, 783.99, 659.25, 587.33},
                0.55,
                6
        );
    }

    private static void writeWavHeader(ByteArrayOutputStream out, int totalFrames, int sampleRate, int channels, int bitsPerSample)
            throws IOException {
        int byteRate = sampleRate * channels * (bitsPerSample / 8);
        int blockAlign = channels * (bitsPerSample / 8);
        int dataSize = totalFrames * blockAlign;
        out.write("RIFF".getBytes(StandardCharsets.US_ASCII));
        writeLittleEndianInt(out, 36 + dataSize);
        out.write("WAVE".getBytes(StandardCharsets.US_ASCII));
        out.write("fmt ".getBytes(StandardCharsets.US_ASCII));
        writeLittleEndianInt(out, 16);
        writeLittleEndianShort(out, (short) 1);
        writeLittleEndianShort(out, (short) channels);
        writeLittleEndianInt(out, sampleRate);
        writeLittleEndianInt(out, byteRate);
        writeLittleEndianShort(out, (short) blockAlign);
        writeLittleEndianShort(out, (short) bitsPerSample);
        out.write("data".getBytes(StandardCharsets.US_ASCII));
        writeLittleEndianInt(out, dataSize);
    }

    private static void writeLittleEndianInt(ByteArrayOutputStream out, int value) {
        out.write(value & 0xff);
        out.write((value >> 8) & 0xff);
        out.write((value >> 16) & 0xff);
        out.write((value >> 24) & 0xff);
    }

    private static void writeLittleEndianShort(ByteArrayOutputStream out, short value) {
        out.write(value & 0xff);
        out.write((value >> 8) & 0xff);
    }
}
