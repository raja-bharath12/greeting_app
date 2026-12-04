package com.wishora.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.AiDesignSuggestRequest;
import com.wishora.dto.WishoraDtos.AiDesignSuggestResponse;
import com.wishora.dto.WishoraDtos.AiMessageRequest;
import com.wishora.dto.WishoraDtos.AiMessageResponse;
import com.wishora.dto.WishoraDtos.ThemeDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class AiMessageService {

    private static final Logger log = LoggerFactory.getLogger(AiMessageService.class);
    private final WishoraProperties properties;
    private final ObjectMapper objectMapper;
    private final ThemeService themeService;
    private final RestTemplate restTemplate = new RestTemplate();

    public AiMessageService(WishoraProperties properties, ObjectMapper objectMapper, ThemeService themeService) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.themeService = themeService;
    }

    public AiMessageResponse generate(AiMessageRequest req) {
        String apiKey = properties.ai() != null ? properties.ai().geminiApiKey() : null;
        String language = req.language() != null && !req.language().isBlank() ? req.language() : "English";
        String tone = req.tone() != null && !req.tone().isBlank() ? req.tone() : "Warm & Heartfelt";
        String action = req.action() != null ? req.action().toLowerCase() : "generate";

        if (apiKey != null && !apiKey.isBlank()) {
            try {
                String prompt = buildPrompt(req, action, tone, language);
                String generated = callGemini(apiKey, prompt);
                if (generated != null && !generated.isBlank()) {
                    return new AiMessageResponse(generated.trim(), "google-gemini", "production", language, tone);
                }
            } catch (Exception ex) {
                log.warn("Gemini API call failed ({}); using development fallback generator", ex.getMessage());
            }
        }

        return new AiMessageResponse(
                buildDevelopmentFallback(req, action, tone, language),
                "wishora-template-ai",
                "development",
                language,
                tone
        );
    }

    public AiDesignSuggestResponse suggestDesign(AiDesignSuggestRequest req) {
        String occasionName = req.occasion();
        String emotion = req.emotion() != null && !req.emotion().isBlank() ? req.emotion() : "special";
        String tone = req.tone() != null && !req.tone().isBlank() ? req.tone() : "Emotional";
        String language = req.language() != null && !req.language().isBlank() ? req.language() : "English";
        String recipient = req.recipientName() != null && !req.recipientName().isBlank() ? req.recipientName() : "You";

        List<ThemeDto> activeThemes = themeService.listThemes(null, null, null);
        ThemeDto matched = activeThemes.stream()
                .filter(t -> t.occasionName().equalsIgnoreCase(occasionName)
                        || t.occasionSlug().equalsIgnoreCase(occasionName))
                .filter(t -> t.emotionTag().equalsIgnoreCase(emotion))
                .findFirst()
                .orElseGet(() -> activeThemes.stream()
                        .filter(t -> t.occasionName().equalsIgnoreCase(occasionName)
                                || t.occasionSlug().equalsIgnoreCase(occasionName))
                        .findFirst()
                        .orElse(activeThemes.isEmpty() ? null : activeThemes.get(0)));

        String revealType = extractJsonField(matched != null ? matched.configJson() : null, "recommendedReveal", "GIFT_BOX");
        AiMessageResponse msgResp = generate(new AiMessageRequest(
                occasionName,
                recipient,
                req.senderName(),
                req.relationship(),
                tone,
                language,
                "Medium",
                "generate",
                null
        ));

        String secretNote = buildSecretNote(occasionName, recipient);
        List<String> captions = buildCaptionIdeas(occasionName, recipient);

        return new AiDesignSuggestResponse(
                matched != null ? matched.id() : null,
                matched != null ? matched.name() : "Royal Gold",
                matched != null ? matched.configJson() : "{\"bg\":\"#0f0c14\",\"accent\":\"#d4af37\",\"particle\":\"confetti\",\"font\":\"Playfair Display\"}",
                revealType,
                msgResp.message(),
                secretNote,
                captions,
                msgResp.provider(),
                msgResp.mode()
        );
    }

    private String callGemini(String apiKey, String prompt) throws Exception {
        String configuredModel = (properties.ai().geminiModel() != null && !properties.ai().geminiModel().isBlank())
                ? properties.ai().geminiModel() : "gemini-3.5-flash-lite";
        List<String> candidateModels = configuredModel.equals("gemini-3.8-flash")
                ? List.of(configuredModel, "gemini-3.5-flash-lite")
                : List.of(configuredModel, "gemini-3.8-flash");

        Exception lastErr = null;
        for (String model : candidateModels) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;
                Map<String, Object> body = Map.of(
                        "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))
                );
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                ResponseEntity<String> response = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);

                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
                if (parts.isArray()) {
                    StringBuilder sb = new StringBuilder();
                    for (JsonNode part : parts) {
                        if (!part.path("thought").asBoolean(false) && part.hasNonNull("text")) {
                            sb.append(part.path("text").asText());
                        }
                    }
                    if (!sb.isEmpty()) {
                        return sb.toString();
                    }
                }
            } catch (Exception ex) {
                lastErr = ex;
                log.warn("Gemini model {} failed ({}); trying fallback if available", model, ex.getMessage());
            }
        }
        if (lastErr != null) throw lastErr;
        return null;
    }

    private String extractJsonField(String json, String field, String fallback) {
        if (json == null || json.isBlank()) return fallback;
        try {
            JsonNode node = objectMapper.readTree(json);
            String val = node.path(field).asText();
            return (val != null && !val.isBlank()) ? val : fallback;
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private String buildSecretNote(String occasion, String recipient) {
        String lower = occasion.toLowerCase();
        if (lower.contains("diwali")) return "P.S. May every diya tonight light up a fresh dream for you, " + recipient + "!";
        if (lower.contains("pongal")) return "P.S. Pongalo Pongal! Wishing your home overflowing joy & sweet sakkarai pongal!";
        if (lower.contains("eid")) return "P.S. Eid Mubarak! Sending warm hugs and festive sweets your way soon.";
        if (lower.contains("wedding") || lower.contains("anniversary")) return "P.S. Here is to a lifetime of midnight laughter and endless adventures together.";
        if (lower.contains("baby")) return "P.S. Can't wait to spoil the little star with tiny shoes and bedtime stories!";
        if (lower.contains("house")) return "P.S. First dinner party at your new place is officially on my calendar!";
        return "P.S. A little surprise awaits you when we meet next — don't forget to smile!";
    }

    private List<String> buildCaptionIdeas(String occasion, String recipient) {
        String lower = occasion.toLowerCase();
        if (lower.contains("wedding") || lower.contains("anniversary")) {
            return List.of("Where our forever began", "Golden moments with " + recipient, "Always & forever");
        }
        if (lower.contains("diwali") || lower.contains("pongal") || lower.contains("eid")) {
            return List.of("Festive lights & family warmth", "Traditions we cherish together", "Shining bright with " + recipient);
        }
        return List.of("Unforgettable moment with " + recipient, "Pure joy captured in time", "Cheers to the memories ahead");
    }

    private String buildPrompt(AiMessageRequest req, String action, String tone, String language) {
        String rel = req.relationship() != null ? req.relationship() : "loved one";
        String len = req.length() != null ? req.length() : "Medium (3-4 sentences)";
        String sender = req.senderName() != null ? req.senderName() : "Someone special";
        return switch (action) {
            case "translate" -> "Translate the following greeting naturally into " + language
                    + " preserving emotion and warmth. Return only the greeting text:\n\n" + req.existingMessage();
            case "rewrite" -> "Rewrite the following greeting in a " + tone + " tone in " + language
                    + " for " + req.recipientName() + " (" + rel + "). Return only the greeting text:\n\n" + req.existingMessage();
            default -> "Write a personalised " + req.occasion() + " greeting in " + language
                    + " for " + req.recipientName() + " from " + sender + " (relationship: " + rel + "). "
                    + "Tone: " + tone + ". Length: " + len + ". "
                    + "Make it memorable, authentic, and avoid clichés. Return only the greeting text.";
        };
    }

    private String buildDevelopmentFallback(AiMessageRequest req, String action, String tone, String language) {
        String recipient = req.recipientName();
        String rel = req.relationship() != null && !req.relationship().isBlank() ? req.relationship() : "dear friend";
        String occasion = req.occasion();

        if ("translate".equals(action) && req.existingMessage() != null && !req.existingMessage().isBlank()) {
            return switch (language.toLowerCase()) {
                case "tamil" -> "அன்புள்ள " + recipient + ", " + req.existingMessage() + " — இதயப்பூர்வமான வாழ்த்துக்கள்!";
                case "hindi" -> "प्रिय " + recipient + ", " + req.existingMessage() + " — ढेर सारी शुभकामनाएँ!";
                case "malayalam" -> "പ്രിയപ്പെട്ട " + recipient + ", " + req.existingMessage() + " — ഹൃദയം നിറഞ്ഞ ആശംസകൾ!";
                case "telugu" -> "ప్రియమైన " + recipient + ", " + req.existingMessage() + " — హృదయపూర్వక శుభాకాంక్షలు!";
                default -> req.existingMessage();
            };
        }

        return switch (language.toLowerCase()) {
            case "tamil" -> String.format(
                    "அன்புள்ள %s, இந்த இனிய %s நன்னாளில் என் %s ஆன உங்களுக்கு என் மனமார்ந்த வாழ்த்துக்கள்! உங்கள் வாழ்க்கையில் மகிழ்ச்சி, ஆரோக்கியம் மற்றும் வெற்றி எப்போதும் நிறைந்திருக்கட்டும்.",
                    recipient, occasion, rel);
            case "hindi" -> String.format(
                    "प्रिय %s, इस खास %s के अवसर पर आपको दिल से ढेर सारी शुभकामनाएँ! आप मेरे जीवन के सबसे खास %s हैं, और आपका हर दिन खुशियों से भरा रहे।",
                    recipient, occasion, rel);
            case "malayalam" -> String.format(
                    "പ്രിയപ്പെട്ട %s, ഈ മനോഹരമായ %s ദിനത്തിൽ എന്റെ പ്രിയ %s-ന് ഹൃദയം നിറഞ്ഞ ആശംസകൾ! സന്തോഷവും സ്നേഹവും എന്നും കൂടെയുണ്ടാകട്ടെ.",
                    recipient, occasion, rel);
            case "telugu" -> String.format(
                    "ప్రియమైన %s, ఈ శుభ %s సందర్భంగా నా ప్రియమైన %s కు హృదయపూర్వక శుభాకాంక్షలు! మీ జీవితం ఆనందంతో వెలిగిపోవాలని కోరుకుంటున్నాను.",
                    recipient, occasion, rel);
            default -> {
                if (tone.toLowerCase().contains("funny")) {
                    yield String.format(
                            "Happy %s, %s! Being my %s means you officially get extra cake, zero judgment, and a whole lot of love today. Cheers to another unforgettable year of inside jokes!",
                            occasion, recipient, rel);
                }
                if (tone.toLowerCase().contains("romantic")) {
                    yield String.format(
                            "Dearest %s, every moment with you feels like magic. On this %s, I just want to remind you how deeply cherished you are—today, tomorrow, and always.",
                            recipient, occasion);
                }
                if (tone.toLowerCase().contains("poetic")) {
                    yield String.format(
                            "For %s, on this luminous %s — like starlight tracing a quiet sky, your presence turns ordinary moments into poetry. May every step ahead shimmer with wonder and grace.",
                            recipient, occasion);
                }
                yield String.format(
                        "Dear %s, wishing you a truly unforgettable %s! As my %s, you bring so much warmth, laughter, and light into every moment we share. May everything ahead bring you endless joy.",
                        recipient, occasion, rel);
            }
        };
    }
}
