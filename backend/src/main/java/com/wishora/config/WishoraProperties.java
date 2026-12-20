package com.wishora.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "wishora")
public record WishoraProperties(
        String env,
        String publicBaseUrl,
        Cors cors,
        Jwt jwt,
        Storage storage,
        Redis redis,
        Firebase firebase,
        Ai ai,
        Razorpay razorpay,
        Video video,
        Admin admin
) {
    public record Cors(String allowedOrigins) {}
    public record Jwt(String secret, long expirationMs) {}
    public record Storage(boolean s3Enabled, String s3Bucket, String awsRegion, String cloudfrontDomain, String localDir) {}
    public record Redis(boolean enabled, String host, int port, String queueKey) {}
    public record Firebase(boolean enabled, String projectId, String webApiKey) {}
    public record Ai(
            String geminiApiKey,
            String geminiModel,
            String geminiTtsModel,
            String elevenlabsApiKey,
            String elevenlabsDefaultVoiceId,
            String googleTtsApiKey,
            String videoProvider,
            String runwayApiKey,
            String lumaApiKey
    ) {}
    public record Razorpay(boolean enabled, String keyId, String keySecret) {}
    public record Video(String outputDir) {}
    public record Admin(String allowedEmail) {}
}
