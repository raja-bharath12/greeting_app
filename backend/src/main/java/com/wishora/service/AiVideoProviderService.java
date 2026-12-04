package com.wishora.service;

import com.wishora.config.WishoraProperties;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Provider abstraction for AI-generated cinematic scene backgrounds (Runway, Luma, or reusable templates).
 */
@Service
public class AiVideoProviderService {

    private final WishoraProperties properties;

    public AiVideoProviderService(WishoraProperties properties) {
        this.properties = properties;
    }

    public Map<String, Object> resolveScenePipeline(String themeSlug, String experienceType) {
        String configuredProvider = properties.ai() != null && properties.ai().videoProvider() != null
                ? properties.ai().videoProvider() : "template";

        boolean runwayReady = properties.ai() != null && properties.ai().runwayApiKey() != null && !properties.ai().runwayApiKey().isBlank();
        boolean lumaReady = properties.ai() != null && properties.ai().lumaApiKey() != null && !properties.ai().lumaApiKey().isBlank();

        if ("CINEMATIC".equalsIgnoreCase(experienceType) && "runway".equalsIgnoreCase(configuredProvider) && runwayReady) {
            return Map.of("provider", "runway", "mode", "production", "template", themeSlug);
        }
        if ("CINEMATIC".equalsIgnoreCase(experienceType) && "luma".equalsIgnoreCase(configuredProvider) && lumaReady) {
            return Map.of("provider", "luma", "mode", "production", "template", themeSlug);
        }
        return Map.of("provider", "wishora-template-renderer", "mode", "template", "template", themeSlug);
    }
}
