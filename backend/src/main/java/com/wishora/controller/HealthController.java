package com.wishora.controller;

import com.wishora.config.WishoraProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final WishoraProperties properties;

    public HealthController(WishoraProperties properties) {
        this.properties = properties;
    }

    @GetMapping
    public Map<String, Object> health() {
        Map<String, Object> integrations = new LinkedHashMap<>();
        integrations.put("gemini", hasValue(properties.ai() != null ? properties.ai().geminiApiKey() : null) ? "configured" : "development-fallback");
        integrations.put("elevenlabs", hasValue(properties.ai() != null ? properties.ai().elevenlabsApiKey() : null) ? "configured" : "development-fallback");
        integrations.put("s3", properties.storage() != null && properties.storage().s3Enabled() ? "aws-s3" : "local-storage");
        integrations.put("redis", properties.redis() != null && properties.redis().enabled() ? "redis" : "in-memory-async");
        integrations.put("razorpay", properties.razorpay() != null && properties.razorpay().enabled() ? "razorpay" : "development-sandbox");
        integrations.put("firebase", properties.firebase() != null && properties.firebase().enabled() ? "firebase" : "development-jwt");

        return Map.of(
                "status", "UP",
                "service", "wishora-backend",
                "environment", properties.env() != null ? properties.env() : "development",
                "timestamp", Instant.now().toString(),
                "integrations", integrations
        );
    }

    private boolean hasValue(String val) {
        return val != null && !val.isBlank();
    }
}
