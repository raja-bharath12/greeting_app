package com.wishora.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.entity.Greeting;
import com.wishora.entity.GreetingMedia;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.GreetingMediaRepository;
import com.wishora.repository.GreetingRepository;
import com.wishora.service.StorageService.LoadedAsset;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.*;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class OfflineExportService {

    private static final Logger log = LoggerFactory.getLogger(OfflineExportService.class);
    private static final int MAX_PHOTO_ASSET_BYTES = 8 * 1024 * 1024;
    private static final int MAX_AUDIO_ASSET_BYTES = 12 * 1024 * 1024;

    private final GreetingService greetingService;
    private final GreetingRepository greetingRepository;
    private final GreetingMediaRepository mediaRepository;
    private final StorageService storageService;
    private final BuiltInMusicAudioService builtInMusicAudioService;
    private final ObjectMapper objectMapper;
    private final PlatformTransactionManager transactionManager;

    public OfflineExportService(
            GreetingService greetingService,
            GreetingRepository greetingRepository,
            GreetingMediaRepository mediaRepository,
            StorageService storageService,
            BuiltInMusicAudioService builtInMusicAudioService,
            ObjectMapper objectMapper,
            PlatformTransactionManager transactionManager
    ) {
        this.greetingService = greetingService;
        this.greetingRepository = greetingRepository;
        this.mediaRepository = mediaRepository;
        this.storageService = storageService;
        this.builtInMusicAudioService = builtInMusicAudioService;
        this.objectMapper = objectMapper;
        this.transactionManager = transactionManager;
    }

    public byte[] exportVideoMp4ByGreetingId(Long greetingId) throws IOException {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setReadOnly(true);
        Greeting g = tx.execute(status -> {
            Greeting found = greetingRepository.findById(greetingId)
                    .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
            if (found.getOccasion() != null) found.getOccasion().getName();
            if (found.getTheme() != null) {
                found.getTheme().getName();
                found.getTheme().getConfigJson();
            }
            if (found.getMusic() != null) {
                found.getMusic().getTitle();
                found.getMusic().getAudioUrl();
            }
            return found;
        });
        return exportVideoMp4(g);
    }

    public boolean isFfmpegAvailable() {
        try {
            Process p = new ProcessBuilder("ffmpeg", "-version")
                    .redirectErrorStream(true)
                    .start();
            boolean finished = p.waitFor(4, TimeUnit.SECONDS);
            if (!finished) {
                p.destroyForcibly();
                return false;
            }
            return p.exitValue() == 0;
        } catch (Exception ex) {
            return false;
        }
    }

    public String safeFileSlug(Greeting g) {
        String base = (g.getRecipientName() != null ? g.getRecipientName() : "wishora")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return base.isBlank() ? "wishora-keepsake" : base;
    }

    // =========================================================================
    // 1. SELF-CONTAINED INTERACTIVE OFFLINE HTML
    // =========================================================================
    public byte[] exportInteractiveHtml(Greeting g) {
        List<GreetingMedia> mediaList = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId());
        String effCfgJson = greetingService.resolveEffectiveThemeConfig(g);
        ThemePalette palette = parsePalette(effCfgJson, g);
        String scene3d = "aurora";
        String motif = "";
        try {
            JsonNode cfgNode = effCfgJson != null && !effCfgJson.isBlank() ? objectMapper.readTree(effCfgJson) : null;
            if (cfgNode != null && cfgNode.hasNonNull("scene3d")) scene3d = cfgNode.get("scene3d").asText("aurora");
            if (cfgNode != null && cfgNode.hasNonNull("motif")) motif = cfgNode.get("motif").asText("");
        } catch (Exception ignored) {
            // Fall back to defaults
        }

        List<Map<String, Object>> embeddedPhotos = new ArrayList<>();
        for (GreetingMedia m : mediaList) {
            if ("AUDIO".equalsIgnoreCase(m.getMediaType()) || "VIDEO".equalsIgnoreCase(m.getMediaType())) {
                continue;
            }
            Optional<LoadedAsset> loaded = storageService.loadAssetBytes(m.getMediaUrl(), MAX_PHOTO_ASSET_BYTES);
            String src = loaded
                    .map(a -> "data:" + a.contentType() + ";base64," + Base64.getEncoder().encodeToString(a.bytes()))
                    .orElse(m.getMediaUrl());
            if (src != null && !src.isBlank()) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("url", src);
                item.put("caption", m.getCaption() != null ? m.getCaption() : "");
                item.put("filterPreset", m.getFilterPreset() != null ? m.getFilterPreset() : "none");
                item.put("frameStyle", m.getFrameStyle() != null ? m.getFrameStyle() : "clean");
                item.put("stickerTag", m.getStickerTag() != null ? m.getStickerTag() : "");
                embeddedPhotos.add(item);
            }
        }

        String musicDataUri = resolveAudioAsDataUri(greetingService.resolveEffectiveMusicAudioUrl(g));
        String voiceUrl = (g.getCustomVoiceUrl() != null && !g.getCustomVoiceUrl().isBlank())
                ? g.getCustomVoiceUrl()
                : g.getVoiceAudioUrl();
        String voiceDataUri = resolveAudioAsDataUri(voiceUrl);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("recipientName", nonNull(g.getRecipientName(), "Dear Friend"));
        payload.put("senderName", nonNull(g.getSenderName(), "Someone Special"));
        payload.put("relationship", nonNull(g.getRelationship(), ""));
        payload.put("occasionName", g.resolveOccasionName("Celebration"));
        payload.put("themeName", g.getTheme() != null ? g.getTheme().getName() : "Classic");
        payload.put("language", nonNull(g.getLanguage(), "English"));
        payload.put("message", nonNull(g.getMessage(), ""));
        payload.put("secretMessage", nonNull(g.getSecretMessage(), ""));
        payload.put("surpriseRevealType", nonNull(g.getSurpriseRevealType(), "GIFT_BOX"));
        payload.put("experienceType", nonNull(g.getExperienceType(), "INTERACTIVE"));
        payload.put("musicTitle", nonNull(greetingService.resolveEffectiveMusicTitle(g), "Celebration Melody"));
        payload.put("musicDataUri", musicDataUri != null ? musicDataUri : "");
        payload.put("musicStartSec", g.getMusicStartSec() != null ? g.getMusicStartSec() : 0.0);
        payload.put("musicDurationSec", g.getMusicDurationSec() != null ? g.getMusicDurationSec() : 0.0);
        payload.put("voiceNarrationEnabled", Boolean.TRUE.equals(g.getVoiceNarrationEnabled()));
        payload.put("voiceDataUri", voiceDataUri != null ? voiceDataUri : "");
        payload.put("bg", palette.bgHex);
        payload.put("bgGradient", palette.bgGradient);
        payload.put("accent", palette.accentHex);
        payload.put("secondary", palette.secondaryHex);
        payload.put("lightBg", palette.lightBg);
        payload.put("scene3d", scene3d);
        payload.put("motif", motif);
        payload.put("photos", embeddedPhotos);
        payload.put("chapters", parseChapters(g.getChaptersJson()));
        payload.put("stickers", parseStringList(g.getStickersJson()));
        payload.put("eventConfig", parseObjectMap(g.getEventConfigJson()));
        payload.put("giftConfig", parseObjectMap(g.getGiftConfigJson()));

        String safeJson;
        try {
            safeJson = objectMapper.writeValueAsString(payload)
                    .replace("&", "\\u0026")
                    .replace("<", "\\u003c")
                    .replace(">", "\\u003e")
                    .replace("\u2028", "\\u2028")
                    .replace("\u2029", "\\u2029");
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize offline greeting payload", ex);
        }

        String titleText = escapeHtml("For " + nonNull(g.getRecipientName(), "You") + " — Offline Keepsake");
        String html = buildOfflineHtmlDocument(titleText, palette, safeJson);
        return html.getBytes(StandardCharsets.UTF_8);
    }

    // =========================================================================
    // 2. PHOTO KEEPSAKE POSTER PNG (1080 x 1350)
    // =========================================================================
    public byte[] exportPosterPng(Greeting g) throws IOException {
        String effCfgJson = greetingService.resolveEffectiveThemeConfig(g);
        ThemePalette palette = parsePalette(effCfgJson, g);
        String scene3d = "aurora";
        String motif = "";
        try {
            JsonNode cfgNode = effCfgJson != null && !effCfgJson.isBlank() ? objectMapper.readTree(effCfgJson) : null;
            if (cfgNode != null && cfgNode.hasNonNull("scene3d")) scene3d = cfgNode.get("scene3d").asText("aurora");
            if (cfgNode != null && cfgNode.hasNonNull("motif")) motif = cfgNode.get("motif").asText("");
        } catch (Exception ignored) {
            // Fall back to defaults
        }
        List<BufferedImage> photos = loadGreetingPhotoImages(g.getId(), 1);
        BufferedImage featuredPhoto = photos.isEmpty() ? null : photos.get(0);

        int width = 1080;
        int height = 1350;
        BufferedImage canvas = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = canvas.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, width, height, palette);
            paintFrame(g2d, width, height, palette);

            drawCenteredPill(g2d, palette.occasionName.toUpperCase(Locale.ROOT), width, 118, palette);

            int cursorY = 215;
            String recipient = "For " + nonNull(g.getRecipientName(), "Dear Friend");
            int titleSize = recipient.length() > 18 ? 54 : 68;
            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, titleSize));
            g2d.setColor(palette.primaryText);
            cursorY = drawWrappedCenteredText(g2d, recipient, width, width - 190, cursorY, 74, 2);

            if (featuredPhoto != null) {
                cursorY += 16;
                int frameW = 720;
                int frameH = 400;
                int frameX = (width - frameW) / 2;
                drawFramedImage(g2d, featuredPhoto, frameX, cursorY, frameW, frameH, palette.accentColor);
                cursorY += frameH + 48;
            } else {
                cursorY += 42;
            }

            String msg = nonNull(g.getMessage(), "");
            int msgFontSize = msg.length() > 380 ? 28 : msg.length() > 200 ? 32 : 36;
            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, msgFontSize));
            g2d.setColor(palette.bodyText);
            int maxLines = featuredPhoto != null ? 10 : 16;
            drawWrappedCenteredText(g2d, msg, width, width - 210, cursorY, msgFontSize + 16, maxLines);

            // Sender signoff
            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 22));
            g2d.setColor(palette.mutedText);
            drawCenteredSingleLine(g2d, "WITH WARMTH FROM", width, height - 155);

            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 46));
            g2d.setColor(palette.accentColor);
            drawCenteredSingleLine(g2d, nonNull(g.getSenderName(), "Someone Special"), width, height - 102);
        } finally {
            g2d.dispose();
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(canvas, "png", out);
        return out.toByteArray();
    }

    // =========================================================================
    // 3. PRINTABLE MULTI-PAGE MEMORY BOOK PDF (A4 1240 x 1754)
    // =========================================================================
    public byte[] exportMemoryBookPdf(Greeting g) throws IOException {
        String effCfgJson = greetingService.resolveEffectiveThemeConfig(g);
        ThemePalette palette = parsePalette(effCfgJson, g);
        String scene3d = "aurora";
        String motif = "";
        try {
            JsonNode cfgNode = effCfgJson != null && !effCfgJson.isBlank() ? objectMapper.readTree(effCfgJson) : null;
            if (cfgNode != null && cfgNode.hasNonNull("scene3d")) scene3d = cfgNode.get("scene3d").asText("aurora");
            if (cfgNode != null && cfgNode.hasNonNull("motif")) motif = cfgNode.get("motif").asText("");
        } catch (Exception ignored) {
            // Fall back to defaults
        }
        List<GreetingMedia> mediaRows = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId()).stream()
                .filter(m -> !"AUDIO".equalsIgnoreCase(m.getMediaType()) && !"VIDEO".equalsIgnoreCase(m.getMediaType()))
                .toList();
        List<PhotoEntry> photoEntries = new ArrayList<>();
        for (GreetingMedia m : mediaRows) {
            BufferedImage img = decodePhotoImage(m.getMediaUrl());
            if (img != null) {
                photoEntries.add(new PhotoEntry(img, nonNull(m.getCaption(), "")));
            }
        }
        List<Map<String, String>> chapters = parseChapters(g.getChaptersJson());
        List<String> stickers = parseStringList(g.getStickersJson());

        List<BufferedImage> pages = new ArrayList<>();
        int pageW = 1240;
        int pageH = 1754;

        // Page 1: Cover & Full Letter + Secret Note
        pages.add(renderPdfCoverLetterPage(g, palette, stickers, pageW, pageH));

        // Page 2 (optional): Memory Chapters
        if (!chapters.isEmpty()) {
            pages.add(renderPdfChaptersPage(g, palette, chapters, pageW, pageH));
        }

        // Pages 3+: Photo Album (2 framed photos per A4 page)
        for (int i = 0; i < photoEntries.size(); i += 2) {
            List<PhotoEntry> pair = photoEntries.subList(i, Math.min(i + 2, photoEntries.size()));
            pages.add(renderPdfPhotoAlbumPage(g, palette, pair, i + 1, photoEntries.size(), pageW, pageH));
        }

        return encodeImagesAsPdf14(pages);
    }

    // =========================================================================
    // 4. SERVER-SIDE HD MP4 VIDEO RENDERER (FFMPEG)
    // =========================================================================
    public byte[] exportVideoMp4(Greeting g) throws IOException {
        if (!isFfmpegAvailable()) {
            throw new FfmpegUnavailableException("FFmpeg is not installed on this server.");
        }
        String effCfgJson = greetingService.resolveEffectiveThemeConfig(g);
        ThemePalette palette = parsePalette(effCfgJson, g);
        String scene3d = "aurora";
        String motif = "";
        try {
            JsonNode cfgNode = effCfgJson != null && !effCfgJson.isBlank() ? objectMapper.readTree(effCfgJson) : null;
            if (cfgNode != null && cfgNode.hasNonNull("scene3d")) scene3d = cfgNode.get("scene3d").asText("aurora");
            if (cfgNode != null && cfgNode.hasNonNull("motif")) motif = cfgNode.get("motif").asText("");
        } catch (Exception ignored) {
            // Fall back to defaults
        }
        boolean vertical = "9:16".equals(g.getVideoAspectRatio());
        int w = vertical ? 720 : 1280;
        int h = vertical ? 1280 : 720;

        List<GreetingMedia> mediaRows = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId()).stream()
                .filter(m -> !"AUDIO".equalsIgnoreCase(m.getMediaType()) && !"VIDEO".equalsIgnoreCase(m.getMediaType()))
                .toList();
        List<PhotoEntry> photos = new ArrayList<>();
        for (GreetingMedia m : mediaRows) {
            BufferedImage img = decodePhotoImage(m.getMediaUrl());
            if (img != null) {
                photos.add(new PhotoEntry(img, nonNull(m.getCaption(), "")));
            }
        }
        List<Map<String, String>> chapters = parseChapters(g.getChaptersJson());

        Path workDir = Files.createTempDirectory("wishora-video-");
        try {
            List<SlideSpec> slides = new ArrayList<>();
            int idx = 0;

            Path titlePng = workDir.resolve("slide_" + (idx++) + ".png");
            ImageIO.write(renderVideoTitleSlide(g, palette, w, h), "png", titlePng.toFile());
            slides.add(new SlideSpec(titlePng, 3.5));

            Path msgPng = workDir.resolve("slide_" + (idx++) + ".png");
            ImageIO.write(renderVideoMessageSlide(g, palette, w, h), "png", msgPng.toFile());
            slides.add(new SlideSpec(msgPng, 6.0));

            for (PhotoEntry pe : photos) {
                Path pPng = workDir.resolve("slide_" + (idx++) + ".png");
                ImageIO.write(renderVideoPhotoSlide(pe, palette, w, h), "png", pPng.toFile());
                slides.add(new SlideSpec(pPng, 3.5));
            }

            if (!chapters.isEmpty()) {
                Path chapPng = workDir.resolve("slide_" + (idx++) + ".png");
                ImageIO.write(renderVideoChaptersSlide(chapters, palette, w, h), "png", chapPng.toFile());
                slides.add(new SlideSpec(chapPng, 4.5));
            }

            if (g.getSecretMessage() != null && !g.getSecretMessage().isBlank()) {
                Path secPng = workDir.resolve("slide_" + (idx++) + ".png");
                ImageIO.write(renderVideoSecretSlide(g.getSecretMessage(), palette, w, h), "png", secPng.toFile());
                slides.add(new SlideSpec(secPng, 4.0));
            }

            Path outroPng = workDir.resolve("slide_" + (idx++) + ".png");
            ImageIO.write(renderVideoClosingSlide(g, palette, w, h), "png", outroPng.toFile());
            slides.add(new SlideSpec(outroPng, 3.5));

            // Prepare ffconcat input file
            Path concatTxt = workDir.resolve("slides.ffconcat");
            StringBuilder concat = new StringBuilder("ffconcat version 1.0\n");
            for (SlideSpec s : slides) {
                concat.append("file '").append(s.path.getFileName().toString()).append("'\n");
                concat.append("duration ").append(String.format(Locale.US, "%.2f", s.durationSec)).append("\n");
            }
            // ffconcat requires repeating the last file without duration
            SlideSpec last = slides.get(slides.size() - 1);
            concat.append("file '").append(last.path.getFileName().toString()).append("'\n");
            Files.writeString(concatTxt, concat.toString(), StandardCharsets.UTF_8);

            // Resolve audio (prefer voice + music, or whichever exists)
            Path audioFile = materializePreferredAudio(g, workDir);
            Path outMp4 = workDir.resolve("keepsake.mp4");

            List<String> cmd = new ArrayList<>();
            cmd.add("ffmpeg");
            cmd.add("-y");
            cmd.add("-f");
            cmd.add("concat");
            cmd.add("-safe");
            cmd.add("0");
            cmd.add("-i");
            cmd.add(concatTxt.toAbsolutePath().toString());

            if (audioFile != null) {
                double startSec = g.getMusicStartSec() != null && g.getMusicStartSec() > 0 ? g.getMusicStartSec() : 0.0;
                if (startSec > 0) {
                    cmd.add("-ss");
                    cmd.add(String.format(Locale.US, "%.2f", startSec));
                }
                cmd.add("-stream_loop");
                cmd.add("-1");
                cmd.add("-i");
                cmd.add(audioFile.toAbsolutePath().toString());
            }

            cmd.add("-vf");
            cmd.add("fps=25,scale=" + w + ":" + h + ",format=yuv420p");
            cmd.add("-c:v");
            cmd.add("libx264");
            cmd.add("-preset");
            cmd.add("veryfast");
            cmd.add("-crf");
            cmd.add("23");
            cmd.add("-movflags");
            cmd.add("+faststart");
            if (audioFile != null) {
                cmd.add("-c:a");
                cmd.add("aac");
                cmd.add("-b:a");
                cmd.add("128k");
                cmd.add("-shortest");
            } else {
                cmd.add("-an");
            }
            cmd.add(outMp4.toAbsolutePath().toString());

            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.directory(workDir.toFile());
            pb.redirectErrorStream(true);
            Process process = pb.start();
            String ffmpegLog = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            boolean done = process.waitFor(90, TimeUnit.SECONDS);
            if (!done) {
                process.destroyForcibly();
                throw new IOException("Timed out rendering video keepsake.");
            }
            if (process.exitValue() != 0 || !Files.isRegularFile(outMp4)) {
                log.warn("FFmpeg keepsake render failed (exit {}): {}", process.exitValue(), ffmpegLog);
                throw new IOException("FFmpeg exited with code " + process.exitValue());
            }
            return Files.readAllBytes(outMp4);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IOException("Video rendering interrupted.", ex);
        } finally {
            deleteDirectoryQuietly(workDir);
        }
    }

    // =========================================================================
    // RENDERING & PDF HELPERS
    // =========================================================================
    private BufferedImage renderPdfCoverLetterPage(Greeting g, ThemePalette palette, List<String> stickers, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, palette.occasionName.toUpperCase(Locale.ROOT) + " KEEPSAKE", w, 130, palette);

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 24));
            g2d.setColor(palette.mutedText);
            String rel = g.getRelationship() != null && !g.getRelationship().isBlank()
                    ? ("FOR MY " + g.getRelationship().toUpperCase(Locale.ROOT))
                    : "ESPECIALLY FOR YOU";
            drawCenteredSingleLine(g2d, rel, w, 210);

            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 74));
            g2d.setColor(palette.primaryText);
            int y = drawWrappedCenteredText(g2d, nonNull(g.getRecipientName(), "Dear Friend"), w, w - 220, 290, 82, 2);

            if (!stickers.isEmpty()) {
                g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 20));
                g2d.setColor(palette.accentColor);
                drawCenteredSingleLine(g2d, String.join("  •  ", stickers.subList(0, Math.min(3, stickers.size()))), w, y + 12);
                y += 45;
            }

            // Message card box
            int cardX = 110;
            int cardW = w - 220;
            int cardY = y + 30;
            int cardH = g.getSecretMessage() != null && !g.getSecretMessage().isBlank() ? 720 : 880;
            g2d.setColor(palette.cardSurface);
            g2d.fill(new RoundRectangle2D.Double(cardX, cardY, cardW, cardH, 32, 32));
            g2d.setColor(withAlpha(palette.accentColor, 140));
            g2d.setStroke(new BasicStroke(2f));
            g2d.draw(new RoundRectangle2D.Double(cardX, cardY, cardW, cardH, 32, 32));

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 32));
            g2d.setColor(palette.bodyText);
            drawWrappedCenteredText(g2d, nonNull(g.getMessage(), ""), w, cardW - 100, cardY + 85, 48, 14);

            if (g.getSecretMessage() != null && !g.getSecretMessage().isBlank()) {
                int secY = cardY + cardH + 34;
                int secH = 190;
                g2d.setColor(withAlpha(palette.accentColor, 28));
                g2d.fill(new RoundRectangle2D.Double(cardX, secY, cardW, secH, 24, 24));
                g2d.setColor(withAlpha(palette.accentColor, 160));
                g2d.draw(new RoundRectangle2D.Double(cardX, secY, cardW, secH, 24, 24));

                g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 20));
                g2d.setColor(palette.accentColor);
                drawCenteredSingleLine(g2d, "SECRET P.S. NOTE", w, secY + 46);

                g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 26));
                g2d.setColor(palette.primaryText);
                drawWrappedCenteredText(g2d, g.getSecretMessage(), w, cardW - 90, secY + 95, 36, 3);
            }

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 22));
            g2d.setColor(palette.mutedText);
            drawCenteredSingleLine(g2d, "WITH WARMTH FROM", w, h - 155);

            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 48));
            g2d.setColor(palette.accentColor);
            drawCenteredSingleLine(g2d, nonNull(g.getSenderName(), "Someone Special"), w, h - 100);
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderPdfChaptersPage(Greeting g, ThemePalette palette, List<Map<String, String>> chapters, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, "MEMORY CHAPTERS", w, 130, palette);
            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 48));
            g2d.setColor(palette.primaryText);
            drawCenteredSingleLine(g2d, "Our Story For " + nonNull(g.getRecipientName(), "You"), w, 220);

            int cardX = 115;
            int cardW = w - 230;
            int y = 290;
            int limit = Math.min(chapters.size(), 5);
            for (int i = 0; i < limit; i++) {
                Map<String, String> ch = chapters.get(i);
                int boxH = 240;
                g2d.setColor(palette.cardSurface);
                g2d.fill(new RoundRectangle2D.Double(cardX, y, cardW, boxH, 26, 26));
                g2d.setColor(withAlpha(palette.accentColor, 140));
                g2d.setStroke(new BasicStroke(2f));
                g2d.draw(new RoundRectangle2D.Double(cardX, y, cardW, boxH, 26, 26));

                String date = ch.getOrDefault("date", "");
                String title = ch.getOrDefault("title", "Chapter " + (i + 1));
                String note = ch.getOrDefault("note", "");

                g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 20));
                g2d.setColor(palette.accentColor);
                drawLeftSingleLine(g2d, date.isBlank() ? ("CHAPTER " + (i + 1)) : date.toUpperCase(Locale.ROOT), cardX + 36, y + 48);

                g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 34));
                g2d.setColor(palette.primaryText);
                drawLeftSingleLine(g2d, truncate(title, 48), cardX + 36, y + 96);

                g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 25));
                g2d.setColor(palette.bodyText);
                drawWrappedLeftText(g2d, note, cardX + 36, y + 144, cardW - 72, 34, 3);

                y += boxH + 30;
            }
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderPdfPhotoAlbumPage(
            Greeting g, ThemePalette palette, List<PhotoEntry> pair, int startNum, int totalPhotos, int w, int h
    ) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, "CHERISHED MEMORIES (" + startNum + "–" + (startNum + pair.size() - 1) + " OF " + totalPhotos + ")", w, 125, palette);

            int frameW = w - 240;
            int frameH = 560;
            int frameX = (w - frameW) / 2;
            int y = 210;

            for (PhotoEntry pe : pair) {
                drawFramedImage(g2d, pe.image, frameX, y, frameW, frameH, palette.accentColor);
                if (!pe.caption.isBlank()) {
                    g2d.setFont(pickFont(Font.SERIF, Font.ITALIC, 28));
                    g2d.setColor(palette.primaryText);
                    drawWrappedCenteredText(g2d, pe.caption, w, frameW, y + frameH + 44, 34, 2);
                }
                y += frameH + 145;
            }
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoTitleSlide(Greeting g, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, palette.occasionName.toUpperCase(Locale.ROOT), w, (int) (h * 0.28), palette);
            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, w < 900 ? 54 : 74));
            g2d.setColor(palette.primaryText);
            int y = drawWrappedCenteredText(g2d, "For " + nonNull(g.getRecipientName(), "Dear Friend"), w, w - 160, (int) (h * 0.48), 80, 2);

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 28));
            g2d.setColor(palette.accentColor);
            drawCenteredSingleLine(g2d, "From " + nonNull(g.getSenderName(), "Someone Special"), w, y + 48);
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoMessageSlide(Greeting g, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            int padX = w < 900 ? 64 : 110;
            int padY = h < 900 ? 84 : 130;
            int cardW = w - padX * 2;
            int cardH = h - padY * 2;
            g2d.setColor(palette.cardSurface);
            g2d.fill(new RoundRectangle2D.Double(padX, padY, cardW, cardH, 32, 32));
            g2d.setColor(withAlpha(palette.accentColor, 160));
            g2d.setStroke(new BasicStroke(2.5f));
            g2d.draw(new RoundRectangle2D.Double(padX, padY, cardW, cardH, 32, 32));

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 22));
            g2d.setColor(palette.accentColor);
            drawCenteredSingleLine(g2d, "DEAR " + nonNull(g.getRecipientName(), "FRIEND").toUpperCase(Locale.ROOT), w, padY + 66);

            String msg = nonNull(g.getMessage(), "");
            int fSize = msg.length() > 300 ? 24 : msg.length() > 160 ? 28 : 34;
            g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, fSize));
            g2d.setColor(palette.bodyText);
            drawWrappedCenteredText(g2d, msg, w, cardW - 96, padY + 135, fSize + 15, h > 900 ? 18 : 10);
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoPhotoSlide(PhotoEntry pe, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            int frameW = w - (w < 900 ? 100 : 220);
            int frameH = h - (pe.caption.isBlank() ? 160 : 230);
            int frameX = (w - frameW) / 2;
            int frameY = 85;
            drawFramedImage(g2d, pe.image, frameX, frameY, frameW, frameH, palette.accentColor);

            if (!pe.caption.isBlank()) {
                g2d.setFont(pickFont(Font.SERIF, Font.ITALIC, 28));
                g2d.setColor(palette.primaryText);
                drawWrappedCenteredText(g2d, pe.caption, w, frameW, frameY + frameH + 54, 34, 2);
            }
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoChaptersSlide(List<Map<String, String>> chapters, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, "MEMORY CHAPTERS", w, 96, palette);
            int y = 165;
            int cardX = w < 900 ? 64 : 120;
            int cardW = w - cardX * 2;
            int maxShow = Math.min(chapters.size(), w < 900 ? 4 : 3);
            for (int i = 0; i < maxShow; i++) {
                Map<String, String> ch = chapters.get(i);
                int boxH = (h - 240) / maxShow - 18;
                g2d.setColor(palette.cardSurface);
                g2d.fill(new RoundRectangle2D.Double(cardX, y, cardW, boxH, 22, 22));
                g2d.setColor(withAlpha(palette.accentColor, 140));
                g2d.draw(new RoundRectangle2D.Double(cardX, y, cardW, boxH, 22, 22));

                g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 28));
                g2d.setColor(palette.accentColor);
                drawLeftSingleLine(g2d, truncate(ch.getOrDefault("title", "Chapter"), 46), cardX + 28, y + 44);

                g2d.setFont(pickFont(Font.SANS_SERIF, Font.PLAIN, 22));
                g2d.setColor(palette.bodyText);
                drawWrappedLeftText(g2d, ch.getOrDefault("note", ""), cardX + 28, y + 84, cardW - 56, 30, 2);
                y += boxH + 18;
            }
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoSecretSlide(String secret, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            drawCenteredPill(g2d, "SECRET P.S. NOTE", w, (int) (h * 0.30), palette);
            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, 34));
            g2d.setColor(palette.primaryText);
            drawWrappedCenteredText(g2d, secret, w, w - 180, (int) (h * 0.46), 46, 6);
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private BufferedImage renderVideoClosingSlide(Greeting g, ThemePalette palette, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = img.createGraphics();
        try {
            configureQuality(g2d);
            paintBackdrop(g2d, w, h, palette);
            paintFrame(g2d, w, h, palette);

            g2d.setFont(pickFont(Font.SANS_SERIF, Font.BOLD, 24));
            g2d.setColor(palette.mutedText);
            drawCenteredSingleLine(g2d, "WITH WARMTH FROM", w, (int) (h * 0.44));

            g2d.setFont(pickFont(Font.SERIF, Font.BOLD, w < 900 ? 52 : 68));
            g2d.setColor(palette.accentColor);
            drawCenteredSingleLine(g2d, nonNull(g.getSenderName(), "Someone Special"), w, (int) (h * 0.56));
        } finally {
            g2d.dispose();
        }
        return img;
    }

    private byte[] encodeImagesAsPdf14(List<BufferedImage> pages) throws IOException {
        // Pure PDF 1.4 wrapping high-quality JPEG XObjects (A4 = 595 x 842 pt)
        ByteArrayOutputStream pdf = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        offsets.add(0); // obj 0 placeholder

        pdf.write("%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n".getBytes(StandardCharsets.ISO_8859_1));

        int pageCount = pages.size();
        // Object numbering:
        // 1: Catalog
        // 2: Pages
        // For i in 0..pageCount-1:
        //   pageObjId = 3 + i*3
        //   contentObjId = 4 + i*3
        //   imageObjId = 5 + i*3

        // 1: Catalog
        offsets.add(pdf.size());
        pdf.write("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));

        // 2: Pages
        offsets.add(pdf.size());
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            if (i > 0) kids.append(' ');
            kids.append(3 + i * 3).append(" 0 R");
        }
        String pagesObj = "2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + pageCount + " >>\nendobj\n";
        pdf.write(pagesObj.getBytes(StandardCharsets.ISO_8859_1));

        for (int i = 0; i < pageCount; i++) {
            BufferedImage pageImg = pages.get(i);
            byte[] jpegBytes = toJpegBytes(pageImg, 0.90f);

            int pageObjId = 3 + i * 3;
            int contentObjId = 4 + i * 3;
            int imageObjId = 5 + i * 3;
            String imgName = "Im" + i;

            // Page object (595 x 842 pt)
            offsets.add(pdf.size());
            String pageStr = String.format(Locale.US,
                    "%d 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /%s %d 0 R >> >> /Contents %d 0 R >>\nendobj\n",
                    pageObjId, imgName, imageObjId, contentObjId);
            pdf.write(pageStr.getBytes(StandardCharsets.ISO_8859_1));

            // Content stream
            String streamStr = String.format(Locale.US, "q\n595 0 0 842 0 0 cm\n/%s Do\nQ\n", imgName);
            byte[] streamBytes = streamStr.getBytes(StandardCharsets.ISO_8859_1);
            offsets.add(pdf.size());
            String contentHeader = contentObjId + " 0 obj\n<< /Length " + streamBytes.length + " >>\nstream\n";
            pdf.write(contentHeader.getBytes(StandardCharsets.ISO_8859_1));
            pdf.write(streamBytes);
            pdf.write("\nendstream\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));

            // Image XObject
            offsets.add(pdf.size());
            String imgHeader = String.format(Locale.US,
                    "%d 0 obj\n<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n",
                    imageObjId, pageImg.getWidth(), pageImg.getHeight(), jpegBytes.length);
            pdf.write(imgHeader.getBytes(StandardCharsets.ISO_8859_1));
            pdf.write(jpegBytes);
            pdf.write("\nendstream\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));
        }

        int xrefStart = pdf.size();
        int totalObjects = offsets.size();
        StringBuilder xref = new StringBuilder();
        xref.append("xref\n0 ").append(totalObjects).append('\n');
        xref.append("0000000000 65535 f \n");
        for (int i = 1; i < totalObjects; i++) {
            xref.append(String.format(Locale.US, "%010d 00000 n \n", offsets.get(i)));
        }
        xref.append("trailer\n<< /Size ").append(totalObjects).append(" /Root 1 0 R >>\n");
        xref.append("startxref\n").append(xrefStart).append("\n%%EOF\n");
        pdf.write(xref.toString().getBytes(StandardCharsets.ISO_8859_1));
        return pdf.toByteArray();
    }

    private byte[] toJpegBytes(BufferedImage img, float quality) throws IOException {
        BufferedImage rgb = img.getType() == BufferedImage.TYPE_INT_RGB
                ? img
                : toRgbImage(img);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            ImageIO.write(rgb, "jpg", baos);
            return baos.toByteArray();
        }
        ImageWriter writer = writers.next();
        try (MemoryCacheImageOutputStream mos = new MemoryCacheImageOutputStream(baos)) {
            writer.setOutput(mos);
            ImageWriteParam param = writer.getDefaultWriteParam();
            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(quality);
            }
            writer.write(null, new IIOImage(rgb, null, null), param);
        } finally {
            writer.dispose();
        }
        return baos.toByteArray();
    }

    private BufferedImage toRgbImage(BufferedImage src) {
        BufferedImage copy = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = copy.createGraphics();
        g.drawImage(src, 0, 0, Color.BLACK, null);
        g.dispose();
        return copy;
    }

    // =========================================================================
    // IMAGE & AUDIO RESOLUTION HELPERS
    // =========================================================================
    private List<BufferedImage> loadGreetingPhotoImages(Long greetingId, int limit) {
        List<BufferedImage> result = new ArrayList<>();
        for (GreetingMedia m : mediaRepository.findByGreetingIdOrderBySortOrderAsc(greetingId)) {
            if ("AUDIO".equalsIgnoreCase(m.getMediaType()) || "VIDEO".equalsIgnoreCase(m.getMediaType())) {
                continue;
            }
            BufferedImage img = decodePhotoImage(m.getMediaUrl());
            if (img != null) {
                result.add(img);
                if (result.size() >= limit) break;
            }
        }
        return result;
    }

    private BufferedImage decodePhotoImage(String url) {
        Optional<LoadedAsset> loadedOpt = storageService.loadAssetBytes(url, MAX_PHOTO_ASSET_BYTES);
        if (loadedOpt.isEmpty()) return null;
        byte[] bytes = loadedOpt.get().bytes();
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
            if (img != null) return img;
        } catch (Exception ignored) {
        }
        // Fallback: use ffmpeg (if present) to decode WebP/AVIF into PNG
        if (isFfmpegAvailable()) {
            Path tempDir = null;
            try {
                tempDir = Files.createTempDirectory("wishora-img-");
                Path inFile = tempDir.resolve("in.img");
                Path outPng = tempDir.resolve("out.png");
                Files.write(inFile, bytes);
                Process p = new ProcessBuilder("ffmpeg", "-y", "-i", inFile.toString(), "-frames:v", "1", outPng.toString())
                        .redirectErrorStream(true).start();
                if (p.waitFor(10, TimeUnit.SECONDS) && p.exitValue() == 0 && Files.isRegularFile(outPng)) {
                    return ImageIO.read(outPng.toFile());
                }
            } catch (Exception ignored) {
            } finally {
                if (tempDir != null) deleteDirectoryQuietly(tempDir);
            }
        }
        return null;
    }

    private Optional<LoadedAsset> loadAudioAssetBytes(String url) {
        if (url == null || url.isBlank()) return Optional.empty();
        String trimmed = url.trim();
        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("^(?:https?://[^/]+)?/api/music/tracks/(\\d+)/audio(?:\\?.*)?$")
                .matcher(trimmed);
        if (m.matches()) {
            try {
                Long trackId = Long.parseLong(m.group(1));
                Optional<LoadedAsset> builtIn = builtInMusicAudioService.loadTrackAudioBytes(trackId, MAX_AUDIO_ASSET_BYTES);
                if (builtIn.isPresent()) {
                    return builtIn;
                }
            } catch (NumberFormatException ignored) {
            }
        }
        return storageService.loadAssetBytes(trimmed, MAX_AUDIO_ASSET_BYTES);
    }

    private String resolveAudioAsDataUri(String url) {
        if (url == null || url.isBlank()) return null;
        return loadAudioAssetBytes(url)
                .map(a -> "data:" + a.contentType() + ";base64," + Base64.getEncoder().encodeToString(a.bytes()))
                .orElse(null);
    }

    private Path materializePreferredAudio(Greeting g, Path workDir) {
        String voiceUrl = (g.getCustomVoiceUrl() != null && !g.getCustomVoiceUrl().isBlank())
                ? g.getCustomVoiceUrl()
                : g.getVoiceAudioUrl();
        String musicUrl = greetingService.resolveEffectiveMusicAudioUrl(g);
        String chosen = (musicUrl != null && !musicUrl.isBlank()) ? musicUrl : voiceUrl;
        if (chosen == null || chosen.isBlank()) {
            return null;
        }
        Optional<LoadedAsset> assetOpt = loadAudioAssetBytes(chosen);
        if (assetOpt.isEmpty()) return null;
        LoadedAsset asset = assetOpt.get();
        String ext = switch (asset.contentType()) {
            case "audio/wav", "audio/x-wav", "audio/wave" -> ".wav";
            case "audio/mp4", "audio/x-m4a", "audio/m4a" -> ".m4a";
            case "audio/ogg", "application/ogg" -> ".ogg";
            case "audio/webm" -> ".webm";
            default -> ".mp3";
        };
        try {
            Path target = workDir.resolve("audio" + ext);
            Files.write(target, asset.bytes());
            return target;
        } catch (IOException ex) {
            return null;
        }
    }

    // =========================================================================
    // GRAPHICS2D PAINTING PRIMITIVES
    // =========================================================================
    private void configureQuality(Graphics2D g2d) {
        g2d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2d.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g2d.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
    }

    private void paintBackdrop(Graphics2D g2d, int w, int h, ThemePalette p) {
        Color corner = blend(p.bgColor, p.secondaryColor, p.lightBg ? 0.16f : 0.28f);
        g2d.setPaint(new GradientPaint(0, 0, p.bgColor, w, h, corner));
        g2d.fillRect(0, 0, w, h);

        g2d.setColor(withAlpha(p.accentColor, p.lightBg ? 32 : 42));
        g2d.fillOval(-w / 8, -h / 8, w / 2, w / 2);
        g2d.setColor(withAlpha(p.secondaryColor, p.lightBg ? 26 : 36));
        g2d.fillOval(w - w / 3, h - w / 3, w / 2, w / 2);
    }

    private void paintFrame(Graphics2D g2d, int w, int h, ThemePalette p) {
        int m1 = Math.max(28, Math.min(w, h) / 26);
        int m2 = m1 + 14;
        g2d.setStroke(new BasicStroke(3.5f));
        g2d.setColor(withAlpha(p.accentColor, 185));
        g2d.draw(new RoundRectangle2D.Double(m1, m1, w - m1 * 2, h - m1 * 2, 32, 32));
        g2d.setStroke(new BasicStroke(1.5f));
        g2d.setColor(withAlpha(p.secondaryColor, 100));
        g2d.draw(new RoundRectangle2D.Double(m2, m2, w - m2 * 2, h - m2 * 2, 22, 22));
    }

    private void drawCenteredPill(Graphics2D g2d, String text, int canvasWidth, int y, ThemePalette p) {
        Font font = pickFont(Font.SANS_SERIF, Font.BOLD, 20);
        g2d.setFont(font);
        FontMetrics fm = g2d.getFontMetrics();
        int pillW = Math.min(canvasWidth - 120, fm.stringWidth(text) + 56);
        int pillH = 44;
        int pillX = (canvasWidth - pillW) / 2;
        int pillY = y - 30;
        g2d.setColor(withAlpha(p.accentColor, 36));
        g2d.fill(new RoundRectangle2D.Double(pillX, pillY, pillW, pillH, 24, 24));
        g2d.setColor(withAlpha(p.accentColor, 175));
        g2d.setStroke(new BasicStroke(1.8f));
        g2d.draw(new RoundRectangle2D.Double(pillX, pillY, pillW, pillH, 24, 24));
        g2d.setColor(p.lightBg ? p.primaryText : p.accentColor);
        drawCenteredSingleLine(g2d, text, canvasWidth, y);
    }

    private void drawFramedImage(Graphics2D g2d, BufferedImage photo, int x, int y, int w, int h, Color accent) {
        Shape oldClip = g2d.getClip();
        RoundRectangle2D rr = new RoundRectangle2D.Double(x, y, w, h, 28, 28);
        g2d.setClip(rr);

        double imgRatio = (double) photo.getWidth() / photo.getHeight();
        double boxRatio = (double) w / h;
        int drawW, drawH, drawX, drawY;
        if (imgRatio > boxRatio) {
            drawH = h;
            drawW = (int) Math.round(h * imgRatio);
            drawX = x - (drawW - w) / 2;
            drawY = y;
        } else {
            drawW = w;
            drawH = (int) Math.round(w / imgRatio);
            drawX = x;
            drawY = y - (drawH - h) / 2;
        }
        g2d.drawImage(photo, drawX, drawY, drawW, drawH, null);
        g2d.setClip(oldClip);

        g2d.setColor(withAlpha(accent, 195));
        g2d.setStroke(new BasicStroke(3.5f));
        g2d.draw(rr);
    }

    private int drawWrappedCenteredText(Graphics2D g2d, String text, int canvasWidth, int maxLineWidth, int startY, int lineHeight, int maxLines) {
        List<String> lines = wrapText(text, g2d.getFontMetrics(), maxLineWidth, maxLines);
        int y = startY;
        for (String line : lines) {
            drawCenteredSingleLine(g2d, line, canvasWidth, y);
            y += lineHeight;
        }
        return y;
    }

    private void drawWrappedLeftText(Graphics2D g2d, String text, int x, int startY, int maxLineWidth, int lineHeight, int maxLines) {
        List<String> lines = wrapText(text, g2d.getFontMetrics(), maxLineWidth, maxLines);
        int y = startY;
        for (String line : lines) {
            g2d.drawString(line, x, y);
            y += lineHeight;
        }
    }

    private void drawCenteredSingleLine(Graphics2D g2d, String text, int canvasWidth, int y) {
        FontMetrics fm = g2d.getFontMetrics();
        int x = Math.max(36, (canvasWidth - fm.stringWidth(text)) / 2);
        g2d.drawString(text, x, y);
    }

    private void drawLeftSingleLine(Graphics2D g2d, String text, int x, int y) {
        g2d.drawString(text, x, y);
    }

    private List<String> wrapText(String raw, FontMetrics fm, int maxWidth, int maxLines) {
        List<String> lines = new ArrayList<>();
        if (raw == null || raw.isBlank()) return lines;
        for (String paragraph : raw.replace("\r", "").split("\n")) {
            if (paragraph.isBlank()) {
                if (!lines.isEmpty() && lines.size() < maxLines) lines.add("");
                continue;
            }
            StringBuilder current = new StringBuilder();
            for (String word : paragraph.split("\\s+")) {
                if (word.isEmpty()) continue;
                String candidate = current.isEmpty() ? word : current + " " + word;
                if (fm.stringWidth(candidate) > maxWidth && !current.isEmpty()) {
                    lines.add(current.toString());
                    if (lines.size() >= maxLines) return lines;
                    current = new StringBuilder(word);
                } else {
                    current = new StringBuilder(candidate);
                }
            }
            if (!current.isEmpty() && lines.size() < maxLines) {
                lines.add(current.toString());
            }
            if (lines.size() >= maxLines) break;
        }
        return lines;
    }

    private Font pickFont(String family, int style, int size) {
        return new Font(family, style, size);
    }

    // =========================================================================
    // CONFIG & JSON HELPERS
    // =========================================================================
    private ThemePalette parsePalette(String themeConfigJson) {
        String bg = "#0f0c14";
        String bgGradient = "";
        String accent = "#d4af37";
        String secondary = "#f59e0b";
        try {
            if (themeConfigJson != null && !themeConfigJson.isBlank()) {
                JsonNode n = objectMapper.readTree(themeConfigJson);
                if (n.hasNonNull("bg")) bg = n.get("bg").asText();
                if (n.hasNonNull("bgGradient")) bgGradient = n.get("bgGradient").asText();
                if (n.hasNonNull("accent")) accent = n.get("accent").asText();
                if (n.hasNonNull("secondary")) secondary = n.get("secondary").asText();
            }
        } catch (Exception ignored) {
        }
        Color bgColor = parseHex(bg, new Color(15, 12, 20));
        Color accentColor = parseHex(accent, new Color(212, 175, 55));
        Color secondaryColor = parseHex(secondary, new Color(245, 158, 11));
        double luminance = (0.299 * bgColor.getRed() + 0.587 * bgColor.getGreen() + 0.114 * bgColor.getBlue()) / 255.0;
        boolean lightBg = luminance > 0.62;
        Color primaryText = lightBg ? new Color(15, 23, 42) : Color.WHITE;
        Color bodyText = lightBg ? new Color(30, 41, 59) : new Color(241, 245, 249);
        Color mutedText = lightBg ? new Color(71, 85, 105) : new Color(203, 213, 225);
        Color cardSurface = lightBg ? new Color(255, 255, 255, 215) : new Color(15, 23, 42, 175);
        return new ThemePalette(bg, bgGradient.isBlank() ? bg : bgGradient, accent, secondary,
                bgColor, accentColor, secondaryColor, lightBg, primaryText, bodyText, mutedText, cardSurface, "");
    }

    private List<Map<String, String>> parseChapters(String json) {
        List<Map<String, String>> list = new ArrayList<>();
        if (json == null || json.isBlank()) return list;
        try {
            JsonNode arr = objectMapper.readTree(json);
            if (arr.isArray()) {
                for (JsonNode n : arr) {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("title", n.hasNonNull("title") ? n.get("title").asText() : "");
                    m.put("date", n.hasNonNull("date") ? n.get("date").asText() : "");
                    m.put("note", n.hasNonNull("note") ? n.get("note").asText() : "");
                    list.add(m);
                }
            }
        } catch (Exception ignored) {
        }
        return list;
    }

    private List<String> parseStringList(String json) {
        List<String> list = new ArrayList<>();
        if (json == null || json.isBlank()) return list;
        try {
            JsonNode arr = objectMapper.readTree(json);
            if (arr.isArray()) {
                for (JsonNode n : arr) {
                    if (n.isTextual()) list.add(n.asText());
                }
            }
        } catch (Exception ignored) {
        }
        return list;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parseObjectMap(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (Exception ignored) {
            return Collections.emptyMap();
        }
    }

    private Color parseHex(String hex, Color fallback) {
        if (hex == null) return fallback;
        String c = hex.trim();
        if (!c.startsWith("#") || c.length() != 7) return fallback;
        try {
            return Color.decode(c);
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    private Color withAlpha(Color c, int alpha) {
        return new Color(c.getRed(), c.getGreen(), c.getBlue(), Math.max(0, Math.min(255, alpha)));
    }

    private Color blend(Color a, Color b, float ratio) {
        float inv = 1.0f - ratio;
        return new Color(
                Math.round(a.getRed() * inv + b.getRed() * ratio),
                Math.round(a.getGreen() * inv + b.getGreen() * ratio),
                Math.round(a.getBlue() * inv + b.getBlue() * ratio)
        );
    }

    private String nonNull(String s, String fallback) {
        return s != null && !s.isBlank() ? s : fallback;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }

    private String escapeHtml(String s) {
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private void deleteDirectoryQuietly(Path dir) {
        try (var walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }
    }

    // =========================================================================
    // OFFLINE INTERACTIVE HTML TEMPLATE (ZERO EXTERNAL DEPENDENCIES)
    // =========================================================================
    private String buildOfflineHtmlDocument(String pageTitle, ThemePalette p, String escapedJsonPayload) {
        String textColor = p.lightBg ? "#0f172a" : "#ffffff";
        String surfaceBg = p.lightBg ? "rgba(255,255,255,0.14)" : "rgba(10,8,18,0.14)";
        String borderCol = p.lightBg ? "rgba(15,23,42,0.2)" : "rgba(255,255,255,0.24)";
        String textShadow = p.lightBg
                ? "0 1px 12px rgba(255,255,255,0.9)"
                : "0 2px 14px rgba(0,0,0,0.82)";
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>%s</title>
                  <style>
                    :root {
                      --bg: %s;
                      --bg-grad: %s;
                      --accent: %s;
                      --secondary: %s;
                      --ink: %s;
                      --surface: %s;
                      --border: %s;
                    }
                    * { box-sizing: border-box; }
                    html, body {
                      margin: 0; padding: 0; min-height: 100%%;
                      background: var(--bg-grad); color: var(--ink);
                      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Georgia, serif;
                      overflow-x: hidden;
                    }
                    #fx-canvas {
                      position: fixed; inset: 0; width: 100%%; height: 100%%;
                      pointer-events: none; z-index: 1;
                    }
                    .wrap {
                      position: relative; z-index: 5;
                      max-width: 860px; margin: 0 auto; padding: 28px 18px 64px;
                    }
                    .topbar {
                      display: flex; flex-wrap: wrap; justify-content: space-between;
                      align-items: center; gap: 10px; margin-bottom: 26px;
                    }
                    .pill {
                      display: inline-flex; align-items: center; gap: 6px;
                      padding: 6px 14px; border-radius: 999px;
                      font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
                      border: 1px solid color-mix(in srgb, var(--accent) 45%%, transparent);
                      background: var(--surface); color: var(--accent);
                      backdrop-filter: blur(10px);
                    }
                    .btn {
                      cursor: pointer; border: 1px solid var(--border);
                      background: var(--surface); color: var(--ink);
                      padding: 8px 14px; border-radius: 999px; font-size: 12px; font-weight: 600;
                      display: inline-flex; align-items: center; gap: 6px;
                      backdrop-filter: blur(10px); transition: transform .15s ease;
                    }
                    .btn:hover { transform: scale(1.04); }
                    .btn-accent {
                      background: var(--accent); color: #0f172a; border-color: transparent; font-weight: 700;
                    }
                    .reveal-stage {
                      min-height: 68vh; display: flex; flex-direction: column;
                      align-items: center; justify-content: center; text-align: center; gap: 20px;
                    }
                    .reveal-box {
                      cursor: pointer; padding: 38px 30px; border-radius: 28px;
                      border: 2px dashed var(--accent); background: var(--surface);
                      max-width: 440px; width: 100%%; box-shadow: 0 24px 60px rgba(0,0,0,0.35);
                      transition: transform .2s ease;
                    }
                    .reveal-box:hover { transform: translateY(-4px) scale(1.02); }
                    .reveal-emoji { font-size: 64px; line-height: 1; margin-bottom: 14px; }
                    .card {
                      background: var(--surface); border: 1.5px solid color-mix(in srgb, var(--accent) 45%%, transparent);
                      border-radius: 26px; padding: 28px 24px; backdrop-filter: blur(2px);
                      box-shadow: 0 18px 46px rgba(0,0,0,0.18); margin-bottom: 22px;
                      text-shadow: %s;
                    }
                    .center { text-align: center; }
                    h1 {
                      font-family: Georgia, 'Times New Roman', serif;
                      font-size: clamp(32px, 5vw, 54px); margin: 10px 0 8px; line-height: 1.12;
                    }
                    .msg {
                      font-size: clamp(16px, 2.2vw, 20px); line-height: 1.65;
                      white-space: pre-line; margin: 0;
                    }
                    .stickers { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
                    .sticker {
                      font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 999px;
                      border: 1px solid color-mix(in srgb, var(--accent) 45%%, transparent);
                      color: var(--accent);
                    }
                    .chapters { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
                    .chapter {
                      background: var(--surface); border: 1px solid var(--border);
                      border-radius: 18px; padding: 16px; text-align: left;
                    }
                    .gallery {
                      display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;
                    }
                    .photo-card {
                      background: #fff; color: #0f172a; padding: 10px 10px 16px;
                      border-radius: 14px; box-shadow: 0 12px 30px rgba(0,0,0,0.25);
                      cursor: pointer; transition: transform .2s ease;
                    }
                    .photo-card:hover { transform: translateY(-3px); }
                    .photo-card img { width: 100%%; height: 220px; object-fit: cover; border-radius: 8px; display: block; }
                    .photo-cap { margin-top: 8px; font-size: 12px; text-align: center; font-style: italic; }
                    .secret-box {
                      border: 1.5px dashed var(--accent); border-radius: 18px; padding: 16px;
                      text-align: center; background: var(--surface); margin-bottom: 22px;
                    }
                    .signoff { text-align: center; margin-top: 28px; }
                    .sender { font-family: Georgia, serif; font-size: 28px; font-weight: 700; color: var(--accent); margin-top: 6px; }
                    .lightbox {
                      position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.88);
                      display: none; align-items: center; justify-content: center; padding: 20px;
                    }
                    .lightbox.open { display: flex; }
                    .lightbox img { max-width: 94vw; max-height: 86vh; border-radius: 14px; }
                    .hidden { display: none !important; }
                  </style>
                </head>
                <body>
                  <canvas id="fx-canvas"></canvas>
                  <div class="wrap">
                    <div class="topbar">
                      <span class="pill" id="occasion-pill">KEEPSAKE</span>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;" id="controls">
                        <button class="btn" id="burst-btn" type="button">✨ Celebrate</button>
                        <button class="btn hidden" id="music-btn" type="button">🎵 Play Music</button>
                        <button class="btn hidden" id="voice-btn" type="button">🔊 Play Voice</button>
                      </div>
                    </div>

                    <div id="reveal-screen" class="reveal-stage">
                      <div class="reveal-box" id="unwrap-btn" role="button" tabindex="0">
                        <div class="reveal-emoji" id="reveal-icon">🎁</div>
                        <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);font-weight:700;" id="reveal-label">Tap to Unwrap</div>
                        <h2 style="font-family:Georgia,serif;margin:10px 0 6px;" id="reveal-title">A Special Surprise</h2>
                        <p style="font-size:13px;opacity:.8;margin:0;" id="reveal-sub">Click anywhere on this card to open your offline keepsake</p>
                      </div>
                    </div>

                    <main id="main-stage" class="hidden">
                      <div class="center" style="margin-bottom:24px;">
                        <div style="font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--accent);font-weight:700;" id="rel-label"></div>
                        <h1 id="recipient-heading"></h1>
                        <div class="stickers" id="stickers-row"></div>
                      </div>

                      <div class="card center">
                        <p class="msg" id="main-message"></p>
                      </div>

                      <div id="secret-wrap" class="secret-box hidden">
                        <button type="button" id="secret-toggle" class="btn btn-accent">🔒 Tap to Reveal Secret P.S. Note</button>
                        <p id="secret-body" class="msg hidden" style="margin-top:12px;font-size:16px;"></p>
                      </div>

                      <div id="chapters-wrap" class="hidden" style="margin-bottom:22px;">
                        <div style="font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);margin-bottom:10px;">📖 Memory Chapters</div>
                        <div class="chapters" id="chapters-grid"></div>
                      </div>

                      <div id="gift-wrap" class="card center hidden"></div>
                      <div id="event-wrap" class="card center hidden"></div>

                      <div id="photos-wrap" class="hidden" style="margin-bottom:22px;">
                        <div style="font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);margin-bottom:10px;">📸 Cherished Memories</div>
                        <div class="gallery" id="photos-grid"></div>
                      </div>

                      <div class="signoff">
                        <div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;opacity:.75;">With warmth from</div>
                        <div class="sender" id="sender-name"></div>
                        <div style="font-size:11px;opacity:.55;margin-top:14px;">Saved Offline Keepsake • Works without internet</div>
                      </div>
                    </main>
                  </div>

                  <div class="lightbox" id="lightbox" onclick="this.classList.remove('open')">
                    <img id="lightbox-img" alt="Memory" />
                  </div>

                  <script id="wishora-data" type="application/json">%s</script>
                  <script>
                    (function () {
                      var data = JSON.parse(document.getElementById('wishora-data').textContent);
                      var REVEAL_ICONS = {
                        CANDLE_LIGHT_UP: ['🕯️', 'Tap to Light Candles (0/3)'],
                        SUNRISE_DAWN: ['🌅', 'Tap to Raise the Sun (0/3)'],
                        BULB_GLOW: ['💡', 'Pull Bulb Cord (0/3)'],
                        CANDLE_BLOW_WISH: ['🎂', 'Tap to Blow Out Candles'],
                        FIREWORK_IGNITE: ['🎆', 'Ignite Sky Fireworks (0/3)'],
                        DIYA_AURA: ['🪔', 'Light Festive Diyas (0/3)'],
                        CONSTELLATION_CONNECT: ['⭐', 'Connect Stars (0/3)'],
                        CURTAIN_SPOTLIGHT: ['🎭', 'Open Velvet Curtains'],
                        FROST_MELT: ['❄️', 'Warm & Melt the Frost'],
                        WAX_ENVELOPE_GLOW: ['📜', 'Break Golden Wax Seal'],
                        GIFT_BOX: ['🎁', 'Tap to Unwrap Gift'],
                        ENVELOPE: ['✉️', 'Tap to Open Letter'],
                        WAX_SEAL: ['📜', 'Tap to Break Wax Seal'],
                        CURTAIN: ['🎭', 'Tap to Open Curtains'],
                        CANDLES: ['🎂', 'Tap to Blow Out Candles'],
                        DIYA_LIGHT: ['🪔', 'Tap to Light the Diya'],
                        SCRATCH_CARD: ['✨', 'Tap to Reveal Foil Card'],
                        HEART_LOCK: ['💖', 'Tap to Unlock Heart'],
                        COUNTDOWN_POP: ['🎉', 'Tap to Pop Celebration']
                      };

                      var pill = document.getElementById('occasion-pill');
                      pill.textContent = (data.occasionName || 'Celebration') + ' • ' + (data.themeName || 'Offline Keepsake');

                      var revMeta = REVEAL_ICONS[data.surpriseRevealType] || REVEAL_ICONS.GIFT_BOX;
                      document.getElementById('reveal-icon').textContent = revMeta[0];
                      document.getElementById('reveal-label').textContent = revMeta[1];
                      document.getElementById('reveal-title').textContent = 'For ' + (data.recipientName || 'You');
                      document.getElementById('reveal-sub').textContent = 'From ' + (data.senderName || 'Someone Special') + ' — Tap to open offline';

                      document.getElementById('rel-label').textContent = data.relationship ? ('For my ' + data.relationship) : 'Especially For You';
                      document.getElementById('recipient-heading').textContent = data.recipientName || 'Dear Friend';
                      document.getElementById('main-message').textContent = data.message || '';
                      document.getElementById('sender-name').textContent = data.senderName || 'Someone Special';

                      var stickersRow = document.getElementById('stickers-row');
                      (data.stickers || []).forEach(function (st) {
                        var el = document.createElement('span');
                        el.className = 'sticker';
                        el.textContent = st;
                        stickersRow.appendChild(el);
                      });

                      if (data.secretMessage) {
                        var sw = document.getElementById('secret-wrap');
                        sw.classList.remove('hidden');
                        var sb = document.getElementById('secret-body');
                        sb.textContent = data.secretMessage;
                        document.getElementById('secret-toggle').onclick = function () {
                          sb.classList.toggle('hidden');
                          launchBurst();
                        };
                      }

                      if (data.chapters && data.chapters.length > 0) {
                        document.getElementById('chapters-wrap').classList.remove('hidden');
                        var cg = document.getElementById('chapters-grid');
                        data.chapters.forEach(function (ch) {
                          var box = document.createElement('div');
                          box.className = 'chapter';
                          if (ch.date) {
                            var d = document.createElement('div');
                            d.style.cssText = 'font-size:10px;font-weight:700;text-transform:uppercase;color:var(--accent);';
                            d.textContent = ch.date;
                            box.appendChild(d);
                          }
                          var t = document.createElement('div');
                          t.style.cssText = 'font-weight:700;font-size:15px;margin:4px 0;';
                          t.textContent = ch.title || 'Chapter';
                          box.appendChild(t);
                          var n = document.createElement('div');
                          n.style.cssText = 'font-size:13px;opacity:.85;line-height:1.5;';
                          n.textContent = ch.note || '';
                          box.appendChild(n);
                          cg.appendChild(box);
                        });
                      }

                      if (data.giftConfig && data.giftConfig.giftEnabled) {
                        var gw = document.getElementById('gift-wrap');
                        gw.classList.remove('hidden');
                        var gt = document.createElement('div');
                        gt.style.cssText = 'font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.12em;';
                        gt.textContent = '🎁 ' + (data.giftConfig.giftTitle || 'Digital Gift');
                        gw.appendChild(gt);
                        if (data.giftConfig.giftCodeOrLink) {
                          var gc = document.createElement('div');
                          gc.style.cssText = 'margin-top:8px;font-size:16px;font-weight:700;';
                          gc.textContent = data.giftConfig.giftCodeOrLink;
                          gw.appendChild(gc);
                        }
                      }

                      if (data.eventConfig && (data.eventConfig.eventTitle || data.eventConfig.venueName)) {
                        var ew = document.getElementById('event-wrap');
                        ew.classList.remove('hidden');
                        var et = document.createElement('div');
                        et.style.cssText = 'font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.12em;';
                        et.textContent = '📅 ' + (data.eventConfig.eventTitle || 'Celebration Details');
                        ew.appendChild(et);
                        var ed = document.createElement('div');
                        ed.style.cssText = 'margin-top:6px;font-size:14px;opacity:.9;';
                        ed.textContent = [data.eventConfig.eventDateTime, data.eventConfig.venueName, data.eventConfig.venueAddress].filter(Boolean).join(' • ');
                        ew.appendChild(ed);
                      }

                      if (data.photos && data.photos.length > 0) {
                        document.getElementById('photos-wrap').classList.remove('hidden');
                        var pg = document.getElementById('photos-grid');
                        data.photos.forEach(function (ph) {
                          var card = document.createElement('div');
                          card.className = 'photo-card';
                          var im = document.createElement('img');
                          im.src = ph.url;
                          im.alt = ph.caption || 'Memory';
                          card.appendChild(im);
                          if (ph.caption) {
                            var cap = document.createElement('div');
                            cap.className = 'photo-cap';
                            cap.textContent = ph.caption;
                            card.appendChild(cap);
                          }
                          card.onclick = function () {
                            document.getElementById('lightbox-img').src = ph.url;
                            document.getElementById('lightbox').classList.add('open');
                          };
                          pg.appendChild(card);
                        });
                      }

                      // Offline Audio (Music + Voice)
                      var musicAudio = null;
                      var musicBtn = document.getElementById('music-btn');
                      var musicPlaying = false;
                      var musicUserPaused = false;
                      if (data.musicDataUri) {
                        musicBtn.classList.remove('hidden');
                        musicAudio = new Audio(data.musicDataUri);
                        musicAudio.loop = true;
                        musicAudio.preload = 'auto';
                        var startAt = Number(data.musicStartSec || 0);
                        var clipDur = Number(data.musicDurationSec || 0);
                        var removeMusicUnlock = function () {};
                        musicAudio.addEventListener('loadedmetadata', function () {
                          if (startAt > 0 && startAt < musicAudio.duration) musicAudio.currentTime = startAt;
                        });
                        musicAudio.addEventListener('play', function () {
                          musicPlaying = true;
                          musicBtn.textContent = '⏸ Pause Music';
                          removeMusicUnlock();
                        });
                        musicAudio.addEventListener('pause', function () {
                          musicPlaying = false;
                          musicBtn.textContent = '🎵 Play Music';
                        });
                        if (clipDur > 0) {
                          musicAudio.addEventListener('timeupdate', function () {
                            if (musicAudio.currentTime >= startAt + clipDur) {
                              musicAudio.currentTime = startAt;
                            }
                          });
                        }
                        var tryStartOfflineMusic = function () {
                          if (!musicAudio || musicPlaying || musicUserPaused) return;
                          if (startAt > 0 && musicAudio.duration && musicAudio.currentTime < startAt) {
                            try { musicAudio.currentTime = startAt; } catch (e) {}
                          }
                          var p = musicAudio.play();
                          if (p && typeof p.catch === 'function') {
                            p.catch(function () {
                              if (musicUserPaused) return;
                              var unlock = function () {
                                removeMusicUnlock();
                                if (!musicPlaying && !musicUserPaused) {
                                  musicAudio.play().catch(function () {});
                                }
                              };
                              removeMusicUnlock = function () {
                                window.removeEventListener('pointerdown', unlock, true);
                                window.removeEventListener('touchstart', unlock, true);
                                window.removeEventListener('keydown', unlock, true);
                              };
                              window.addEventListener('pointerdown', unlock, { once: true, capture: true });
                              window.addEventListener('touchstart', unlock, { once: true, capture: true });
                              window.addEventListener('keydown', unlock, { once: true, capture: true });
                            });
                          }
                        };
                        musicBtn.onclick = function () {
                          removeMusicUnlock();
                          if (musicPlaying) {
                            musicUserPaused = true;
                            musicAudio.pause();
                          } else {
                            musicUserPaused = false;
                            musicAudio.play().catch(function () {});
                          }
                        };
                        tryStartOfflineMusic();
                      }

                      var voiceBtn = document.getElementById('voice-btn');
                      var voiceAudio = data.voiceDataUri ? new Audio(data.voiceDataUri) : null;
                      var speaking = false;
                      if (data.voiceNarrationEnabled) {
                        voiceBtn.classList.remove('hidden');
                        voiceBtn.onclick = function () {
                          if (speaking) {
                            if (voiceAudio) { voiceAudio.pause(); voiceAudio.currentTime = 0; }
                            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                            speaking = false;
                            voiceBtn.textContent = '🔊 Play Voice';
                            return;
                          }
                          if (voiceAudio) {
                            speaking = true;
                            voiceBtn.textContent = '⏹ Stop Voice';
                            voiceAudio.onended = function () { speaking = false; voiceBtn.textContent = '🔊 Play Voice'; };
                            voiceAudio.play().catch(function () { speaking = false; voiceBtn.textContent = '🔊 Play Voice'; });
                          } else if ('speechSynthesis' in window && data.message) {
                            var u = new SpeechSynthesisUtterance(data.message);
                            speaking = true;
                            voiceBtn.textContent = '⏹ Stop Voice';
                            u.onend = u.onerror = function () { speaking = false; voiceBtn.textContent = '🔊 Play Voice'; };
                            window.speechSynthesis.cancel();
                            window.speechSynthesis.speak(u);
                          }
                        };
                      }

                      function playOfflineChime() {
                        try {
                          var Ctx = window.AudioContext || window.webkitAudioContext;
                          if (!Ctx) return;
                          var ctx = new Ctx();
                          [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, idx) {
                            var osc = ctx.createOscillator();
                            var gain = ctx.createGain();
                            osc.type = 'sine';
                            osc.frequency.value = freq;
                            gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.08);
                            gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + idx * 0.08 + 0.02);
                            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.08 + 0.45);
                            osc.connect(gain); gain.connect(ctx.destination);
                            osc.start(ctx.currentTime + idx * 0.08);
                            osc.stop(ctx.currentTime + idx * 0.08 + 0.5);
                          });
                        } catch (e) {}
                      }

                      // Living Atmosphere + Confetti Canvas (paused when tab is hidden)
                      var canvas = document.getElementById('fx-canvas');
                      var ctx = canvas.getContext('2d');
                      var particles = [];
                      var ambient = [];
                      var sceneMode = data.scene3d || 'aurora';
                      var isSnowFx = sceneMode === 'snowfall' || sceneMode === 'white-blizzard' || sceneMode === 'christmas-tree' || sceneMode === 'grand-christmas-forest' || sceneMode === 'santa-sleigh';
                      var isRainFx = sceneMode === 'rain' || sceneMode === 'lightning-storm';
                      var isHoliFx = sceneMode === 'holi-gulal';
                      var isFlameFx = sceneMode === 'living-flame';
                      var isWaterFx = sceneMode === 'water-flow';
                      var holiCols = ['#ec4899', '#facc15', '#06b6d4', '#a855f7', '#22c55e'];
                      var fxHidden = document.hidden;
                      var fxTime = 0;

                      function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
                      window.addEventListener('resize', resize);
                      resize();

                      var ambCount = sceneMode === 'white-blizzard' ? 120 : isSnowFx ? 75 : isRainFx ? 95 : isHoliFx ? 12 : isFlameFx ? 45 : 32;
                      for (var ai = 0; ai < ambCount; ai++) {
                        ambient.push({
                          x: Math.random() * canvas.width,
                          y: Math.random() * canvas.height,
                          r: isHoliFx ? 40 + Math.random() * 85 : isSnowFx ? 2 + Math.random() * 5 : 2 + Math.random() * 3.5,
                          vx: (Math.random() - 0.5) * 1.4,
                          vy: isFlameFx ? -(1 + Math.random() * 2.4) : isRainFx ? 7 + Math.random() * 5 : 0.7 + Math.random() * 1.8,
                          color: isHoliFx ? holiCols[ai %% holiCols.length] : isFlameFx ? (ai %% 2 === 0 ? '#fde047' : '#fb923c') : (ai %% 2 === 0 ? data.accent : '#ffffff'),
                          alpha: isHoliFx ? 0.22 : 0.45 + Math.random() * 0.45
                        });
                      }

                      function launchBurst() {
                        var cols = [data.accent || '#fbbf24', data.secondary || '#ec4899', '#ffffff', '#38bdf8'];
                        for (var i = 0; i < 65; i++) {
                          particles.push({
                            x: canvas.width * (0.25 + Math.random() * 0.5),
                            y: canvas.height * 0.45,
                            vx: (Math.random() - 0.5) * 9,
                            vy: -Math.random() * 10 - 2,
                            size: 4 + Math.random() * 5,
                            color: cols[Math.floor(Math.random() * cols.length)],
                            life: 140
                          });
                        }
                      }
                      document.getElementById('burst-btn').onclick = launchBurst;

                      document.addEventListener('visibilitychange', function () {
                        fxHidden = document.hidden;
                        if (!fxHidden) requestAnimationFrame(tick);
                      });

                      function tick() {
                        if (fxHidden) return;
                        fxTime += 0.025;
                        ctx.clearRect(0, 0, canvas.width, canvas.height);

                        if (isWaterFx) {
                          for (var wi = 0; wi < 3; wi++) {
                            ctx.fillStyle = wi === 0 ? 'rgba(14,165,233,0.16)' : wi === 1 ? 'rgba(34,211,238,0.2)' : 'rgba(186,230,253,0.24)';
                            ctx.beginPath();
                            ctx.moveTo(0, canvas.height);
                            var baseY = canvas.height * (0.68 + wi * 0.09);
                            for (var wx = 0; wx <= canvas.width; wx += 24) {
                              ctx.lineTo(wx, baseY + Math.sin(wx * 0.008 + fxTime * (1.2 + wi * 0.4)) * 18);
                            }
                            ctx.lineTo(canvas.width, canvas.height);
                            ctx.closePath();
                            ctx.fill();
                          }
                        } else if (isFlameFx) {
                          var fg = ctx.createRadialGradient(canvas.width / 2, canvas.height, 10, canvas.width / 2, canvas.height * 0.78, canvas.width * 0.55);
                          fg.addColorStop(0, 'rgba(253,224,71,0.34)');
                          fg.addColorStop(0.5, 'rgba(249,115,22,0.18)');
                          fg.addColorStop(1, 'rgba(0,0,0,0)');
                          ctx.fillStyle = fg;
                          ctx.fillRect(0, 0, canvas.width, canvas.height);
                        }

                        for (var j = 0; j < ambient.length; j++) {
                          var a = ambient[j];
                          a.x += a.vx + (isSnowFx ? Math.sin(fxTime + j) * 0.45 : 0);
                          a.y += a.vy;
                          if (a.y > canvas.height + 24) { a.y = -20; a.x = Math.random() * canvas.width; }
                          if (a.y < -30) { a.y = canvas.height + 16; a.x = Math.random() * canvas.width; }
                          if (a.x > canvas.width + 40) a.x = -20;
                          if (a.x < -40) a.x = canvas.width + 20;
                          ctx.globalAlpha = a.alpha;
                          if (isRainFx) {
                            ctx.strokeStyle = '#bae6fd';
                            ctx.lineWidth = 1.4;
                            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - 4, a.y + 20); ctx.stroke();
                          } else {
                            ctx.fillStyle = isSnowFx ? '#ffffff' : a.color;
                            ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
                          }
                        }

                        for (var i = particles.length - 1; i >= 0; i--) {
                          var pt = particles[i];
                          pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.18; pt.life--;
                          ctx.globalAlpha = Math.max(0, pt.life / 140);
                          ctx.fillStyle = pt.color;
                          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
                          if (pt.life <= 0) particles.splice(i, 1);
                        }
                        ctx.globalAlpha = 1;
                        requestAnimationFrame(tick);
                      }
                      tick();

                      function openGreeting() {
                        document.getElementById('reveal-screen').classList.add('hidden');
                        document.getElementById('main-stage').classList.remove('hidden');
                        playOfflineChime();
                        launchBurst();
                        if (typeof tryStartOfflineMusic === 'function') {
                          tryStartOfflineMusic();
                        }
                      }

                      var progressiveModes = {
                        CANDLE_LIGHT_UP: 3,
                        SUNRISE_DAWN: 3,
                        BULB_GLOW: 3,
                        FIREWORK_IGNITE: 3,
                        DIYA_AURA: 3,
                        CONSTELLATION_CONNECT: 3
                      };
                      var maxSteps = progressiveModes[data.surpriseRevealType] || 1;
                      var stepNow = 0;

                      if (data.surpriseRevealType === 'NONE' || (!data.surpriseRevealType && data.experienceType === 'CLASSIC')) {
                        openGreeting();
                      } else {
                        var ub = document.getElementById('unwrap-btn');
                        var rs = document.getElementById('reveal-screen');
                        if (maxSteps > 1) {
                          rs.style.background = 'rgba(4,4,12,0.9)';
                          rs.style.transition = 'background 400ms ease';
                        }
                        var handleStep = function () {
                          stepNow++;
                          if (stepNow < maxSteps) {
                            var pct = stepNow / maxSteps;
                            rs.style.background = 'radial-gradient(circle, rgba(251,191,36,' + (0.18 + pct * 0.35) + '), rgba(4,4,12,' + (0.88 - pct * 0.65) + '))';
                            document.getElementById('reveal-label').textContent = revMeta[1].replace('0/3', stepNow + '/' + maxSteps).replace('1/3', stepNow + '/' + maxSteps);
                            playOfflineChime();
                          } else {
                            openGreeting();
                          }
                        };
                        ub.onclick = handleStep;
                        ub.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') handleStep(); };
                      }
                    })();
                  </script>
                </body>
                </html>
                """.formatted(
                pageTitle,
                p.bgHex,
                p.bgGradient.replace("\"", "'"),
                p.accentHex,
                p.secondaryHex,
                textColor,
                surfaceBg,
                borderCol,
                textShadow,
                escapedJsonPayload
        );
    }

    public static class FfmpegUnavailableException extends RuntimeException {
        public FfmpegUnavailableException(String message) {
            super(message);
        }
    }

    private record SlideSpec(Path path, double durationSec) {}
    private record PhotoEntry(BufferedImage image, String caption) {}
    private record ThemePalette(
            String bgHex,
            String bgGradient,
            String accentHex,
            String secondaryHex,
            Color bgColor,
            Color accentColor,
            Color secondaryColor,
            boolean lightBg,
            Color primaryText,
            Color bodyText,
            Color mutedText,
            Color cardSurface,
            String occasionName
    ) {
        ThemePalette withOccasion(String occ) {
            return new ThemePalette(bgHex, bgGradient, accentHex, secondaryHex, bgColor, accentColor,
                    secondaryColor, lightBg, primaryText, bodyText, mutedText, cardSurface, occ);
        }
    }

    private ThemePalette parsePalette(String themeConfigJson, Greeting g) {
        return parsePalette(themeConfigJson).withOccasion(
                g.resolveOccasionName("Celebration")
        );
    }
}
