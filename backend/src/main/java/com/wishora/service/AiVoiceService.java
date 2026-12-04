package com.wishora.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.AiVoiceRequest;
import com.wishora.dto.WishoraDtos.AiVoiceResponse;
import com.wishora.dto.WishoraDtos.VoicePresetDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AiVoiceService {

    private static final Logger log = LoggerFactory.getLogger(AiVoiceService.class);

    private record VoiceSpec(
            String id,
            String name,
            String language,
            String langCode,
            String gender,
            String googleVoiceName,
            String elevenLabsVoiceId,
            String geminiVoiceName,
            String description
    ) {
        VoicePresetDto toDto() {
            return new VoicePresetDto(id, name, language, langCode, gender, description);
        }
    }

    private static final List<VoiceSpec> VOICE_SPECS = List.of(
            new VoiceSpec("en-IN-female", "Neerja (Female)", "English", "en-IN", "FEMALE", "en-IN-Neural2-A", "21m00Tcm4TlvDq8ikWAM", "Kore", "Warm expressive English female narration"),
            new VoiceSpec("en-IN-male", "Prabhat (Male)", "English", "en-IN", "MALE", "en-IN-Neural2-B", "pNInz6obpgDQGcFmaJgB", "Orus", "Deep reassuring English male narration"),
            new VoiceSpec("ta-IN-female", "Pallavi (Female)", "Tamil", "ta-IN", "FEMALE", "ta-IN-Wavenet-A", "21m00Tcm4TlvDq8ikWAM", "Kore", "Gentle melodic Tamil female voice"),
            new VoiceSpec("ta-IN-male", "Valluvar (Male)", "Tamil", "ta-IN", "MALE", "ta-IN-Wavenet-B", "pNInz6obpgDQGcFmaJgB", "Orus", "Rich dignified Tamil male voice"),
            new VoiceSpec("hi-IN-female", "Swara (Female)", "Hindi", "hi-IN", "FEMALE", "hi-IN-Neural2-A", "21m00Tcm4TlvDq8ikWAM", "Kore", "Heartfelt Hindi female narration"),
            new VoiceSpec("hi-IN-male", "Madhur (Male)", "Hindi", "hi-IN", "MALE", "hi-IN-Neural2-B", "pNInz6obpgDQGcFmaJgB", "Orus", "Warm storytelling Hindi male voice"),
            new VoiceSpec("ml-IN-female", "Sobhana (Female)", "Malayalam", "ml-IN", "FEMALE", "ml-IN-Wavenet-A", "21m00Tcm4TlvDq8ikWAM", "Kore", "Soft affectionate Malayalam female voice"),
            new VoiceSpec("ml-IN-male", "Midhun (Male)", "Malayalam", "ml-IN", "MALE", "ml-IN-Wavenet-B", "pNInz6obpgDQGcFmaJgB", "Orus", "Clear grounded Malayalam male voice"),
            new VoiceSpec("te-IN-female", "Shruti (Female)", "Telugu", "te-IN", "FEMALE", "te-IN-Standard-A", "21m00Tcm4TlvDq8ikWAM", "Kore", "Bright celebratory Telugu female voice"),
            new VoiceSpec("te-IN-male", "Mohan (Male)", "Telugu", "te-IN", "MALE", "te-IN-Standard-B", "pNInz6obpgDQGcFmaJgB", "Orus", "Warm ceremonial Telugu male voice")
    );

    private final WishoraProperties properties;
    private final StorageService storageService;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate = new RestTemplate();

    public AiVoiceService(WishoraProperties properties, StorageService storageService, ObjectMapper objectMapper) {
        this.properties = properties;
        this.storageService = storageService;
        this.objectMapper = objectMapper;
    }

    public List<VoicePresetDto> getVoiceCatalog(String language) {
        if (language == null || language.isBlank()) {
            return VOICE_SPECS.stream().map(VoiceSpec::toDto).toList();
        }
        String normalized = language.trim();
        List<VoicePresetDto> matched = VOICE_SPECS.stream()
                .filter(v -> v.language().equalsIgnoreCase(normalized))
                .map(VoiceSpec::toDto)
                .toList();
        return matched.isEmpty() ? VOICE_SPECS.stream().map(VoiceSpec::toDto).toList() : matched;
    }

    public AiVoiceResponse generateVoice(AiVoiceRequest req) {
        VoiceSpec spec = resolveVoiceSpec(req.voiceId(), req.language(), req.gender());
        String googleTtsKey = properties.ai() != null ? properties.ai().googleTtsApiKey() : null;
        String elevenLabsKey = properties.ai() != null ? properties.ai().elevenlabsApiKey() : null;
        String geminiKey = properties.ai() != null ? properties.ai().geminiApiKey() : null;

        if (googleTtsKey != null && !googleTtsKey.isBlank()) {
            AiVoiceResponse cloudRes = tryGoogleCloudTts(req, spec, googleTtsKey);
            if (cloudRes != null) return cloudRes;
        }

        if (elevenLabsKey != null && !elevenLabsKey.isBlank()) {
            AiVoiceResponse elevenRes = tryElevenLabsTts(req, spec, elevenLabsKey);
            if (elevenRes != null) return elevenRes;
        }

        if (geminiKey != null && !geminiKey.isBlank()) {
            AiVoiceResponse geminiRes = tryGeminiNativeTts(req, spec, geminiKey);
            if (geminiRes != null) return geminiRes;
        }

        byte[] wav = generateWarmChimeWav(2.5);
        var stored = storageService.storeBytes(wav, "voice", UUID.randomUUID() + "-dev-chime.wav", "audio/wav");
        return new AiVoiceResponse(
                stored.url(),
                spec.id(),
                "wishora-dev-tts",
                "development",
                "Development mode (" + spec.language() + " • " + spec.name() + "): Browser speech synthesis active."
        );
    }

    private AiVoiceResponse tryGoogleCloudTts(AiVoiceRequest req, VoiceSpec spec, String apiKey) {
        try {
            String url = "https://texttospeech.googleapis.com/v1/text:synthesize?key=" + apiKey;
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = Map.of(
                    "input", Map.of("text", req.text()),
                    "voice", Map.of(
                            "languageCode", spec.langCode(),
                            "name", spec.googleVoiceName(),
                            "ssmlGender", spec.gender()
                    ),
                    "audioConfig", Map.of("audioEncoding", "MP3")
            );
            ResponseEntity<String> response = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                String base64Audio = root.path("audioContent").asText();
                if (base64Audio != null && !base64Audio.isBlank()) {
                    byte[] audioBytes = Base64.getDecoder().decode(base64Audio);
                    var stored = storageService.storeBytes(audioBytes, "voice", UUID.randomUUID() + ".mp3", "audio/mpeg");
                    return new AiVoiceResponse(
                            stored.url(),
                            spec.id(),
                            "google-cloud-tts",
                            "production",
                            "Google Cloud neural narration generated (" + spec.language() + " • " + spec.name() + ")."
                    );
                }
            }
        } catch (Exception ex) {
            log.warn("Google Cloud TTS failed ({}); checking fallback providers", ex.getMessage());
        }
        return null;
    }

    private AiVoiceResponse tryElevenLabsTts(AiVoiceRequest req, VoiceSpec spec, String apiKey) {
        try {
            String elevenVoiceId = resolveElevenLabsId(req.voiceId(), spec);
            String url = "https://api.elevenlabs.io/v1/text-to-speech/" + elevenVoiceId;
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("xi-api-key", apiKey);
            headers.setAccept(List.of(MediaType.APPLICATION_OCTET_STREAM));

            Map<String, Object> body = Map.of(
                    "text", req.text(),
                    "model_id", "eleven_multilingual_v2",
                    "voice_settings", Map.of("stability", 0.5, "similarity_boost", 0.75)
            );

            ResponseEntity<byte[]> response = restTemplate.exchange(url, HttpMethod.POST, new HttpEntity<>(body, headers), byte[].class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                var stored = storageService.storeBytes(response.getBody(), "voice", UUID.randomUUID() + ".mp3", "audio/mpeg");
                return new AiVoiceResponse(
                        stored.url(),
                        spec.id(),
                        "elevenlabs",
                        "production",
                        "ElevenLabs neural narration generated (" + spec.language() + " • " + spec.name() + ")."
                );
            }
        } catch (Exception ex) {
            log.warn("ElevenLabs TTS failed ({}); checking fallback providers", ex.getMessage());
        }
        return null;
    }

    private AiVoiceResponse tryGeminiNativeTts(AiVoiceRequest req, VoiceSpec spec, String apiKey) {
        String configuredTtsModel = (properties.ai() != null && properties.ai().geminiTtsModel() != null
                && !properties.ai().geminiTtsModel().isBlank())
                ? properties.ai().geminiTtsModel()
                : "gemini-3.8-flash-lite-tts";

        List<String> ttsModels = configuredTtsModel.equals("gemini-2.5-flash-preview-tts")
                ? List.of(configuredTtsModel, "gemini-3.8-flash-lite-tts")
                : List.of(configuredTtsModel, "gemini-2.5-flash-preview-tts");

        String spokenPrompt = "Read aloud warmly and expressively in " + spec.language() + ": " + req.text();
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", spokenPrompt)))),
                "generationConfig", Map.of(
                        "responseModalities", List.of("AUDIO"),
                        "speechConfig", Map.of(
                                "voiceConfig", Map.of(
                                        "prebuiltVoiceConfig", Map.of("voiceName", spec.geminiVoiceName())
                                )
                        )
                )
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        for (String model : ttsModels) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;
                ResponseEntity<String> response = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
                if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) continue;

                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
                if (!parts.isArray()) continue;

                for (JsonNode part : parts) {
                    JsonNode inlineData = part.path("inlineData");
                    if (!inlineData.hasNonNull("data")) continue;
                    String mimeType = inlineData.path("mimeType").asText("audio/wav").toLowerCase();
                    byte[] rawBytes = Base64.getDecoder().decode(inlineData.path("data").asText());
                    byte[] wavBytes = mimeType.contains("wav")
                            ? rawBytes
                            : wrapPcmAsWav(rawBytes, extractSampleRate(mimeType, 24000));
                    var stored = storageService.storeBytes(wavBytes, "voice", UUID.randomUUID() + ".wav", "audio/wav");
                    return new AiVoiceResponse(
                            stored.url(),
                            spec.id(),
                            "gemini-tts",
                            "production",
                            "Gemini neural narration generated (" + spec.language() + " • " + spec.name() + ")."
                    );
                }
            } catch (Exception ex) {
                log.warn("Gemini TTS model {} failed ({}); trying fallback if available", model, ex.getMessage());
            }
        }
        return null;
    }

    private int extractSampleRate(String mimeType, int defaultRate) {
        int idx = mimeType.indexOf("rate=");
        if (idx < 0) return defaultRate;
        StringBuilder digits = new StringBuilder();
        for (int i = idx + 5; i < mimeType.length(); i++) {
            char ch = mimeType.charAt(i);
            if (Character.isDigit(ch)) digits.append(ch);
            else break;
        }
        try {
            return !digits.isEmpty() ? Integer.parseInt(digits.toString()) : defaultRate;
        } catch (NumberFormatException ignored) {
            return defaultRate;
        }
    }

    private VoiceSpec resolveVoiceSpec(String requestedVoiceId, String requestedLanguage, String requestedGender) {
        if (requestedVoiceId != null && !requestedVoiceId.isBlank()) {
            var direct = VOICE_SPECS.stream()
                    .filter(v -> v.id().equalsIgnoreCase(requestedVoiceId.trim()))
                    .findFirst();
            if (direct.isPresent()) {
                return direct.get();
            }
        }
        String targetLang = (requestedLanguage != null && !requestedLanguage.isBlank()) ? requestedLanguage.trim() : "English";
        String targetGender = (requestedGender != null && requestedGender.equalsIgnoreCase("MALE")) ? "MALE" : "FEMALE";
        return VOICE_SPECS.stream()
                .filter(v -> v.language().equalsIgnoreCase(targetLang) && v.gender().equalsIgnoreCase(targetGender))
                .findFirst()
                .or(() -> VOICE_SPECS.stream().filter(v -> v.language().equalsIgnoreCase(targetLang)).findFirst())
                .orElse(VOICE_SPECS.get(0));
    }

    private String resolveElevenLabsId(String requestedVoiceId, VoiceSpec spec) {
        if (requestedVoiceId != null && !requestedVoiceId.isBlank()
                && !requestedVoiceId.contains("-IN-")
                && requestedVoiceId.length() >= 15) {
            return requestedVoiceId.trim();
        }
        return spec.elevenLabsVoiceId();
    }

    private byte[] generateWarmChimeWav(double durationSeconds) {
        int sampleRate = 22050;
        int numSamples = (int) (durationSeconds * sampleRate);
        byte[] pcm = new byte[numSamples * 2];
        double[] freqs = {523.25, 659.25, 783.99}; // C5-E5-G5 warm chord
        for (int i = 0; i < numSamples; i++) {
            double t = (double) i / sampleRate;
            double envelope = Math.sin(Math.PI * Math.min(1.0, t / durationSeconds));
            double val = 0;
            for (double f : freqs) {
                val += Math.sin(2 * Math.PI * f * t);
            }
            short sample = (short) (val / freqs.length * 0.25 * envelope * 32767);
            pcm[i * 2] = (byte) (sample & 0xff);
            pcm[i * 2 + 1] = (byte) ((sample >> 8) & 0xff);
        }
        return wrapPcmAsWav(pcm, sampleRate);
    }

    private byte[] wrapPcmAsWav(byte[] pcm, int sampleRate) {
        ByteBuffer header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        header.put("RIFF".getBytes());
        header.putInt(36 + pcm.length);
        header.put("WAVE".getBytes());
        header.put("fmt ".getBytes());
        header.putInt(16);
        header.putShort((short) 1);
        header.putShort((short) 1);
        header.putInt(sampleRate);
        header.putInt(sampleRate * 2);
        header.putShort((short) 2);
        header.putShort((short) 16);
        header.put("data".getBytes());
        header.putInt(pcm.length);

        byte[] wav = new byte[44 + pcm.length];
        System.arraycopy(header.array(), 0, wav, 0, 44);
        System.arraycopy(pcm, 0, wav, 44, pcm.length);
        return wav;
    }
}
