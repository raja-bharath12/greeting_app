package com.wishora.controller;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.PublicGreetingResponse;
import com.wishora.service.GreetingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/share")
public class ShareMetadataController {

    private final GreetingService greetingService;
    private final WishoraProperties properties;

    public ShareMetadataController(GreetingService greetingService, WishoraProperties properties) {
        this.greetingService = greetingService;
        this.properties = properties;
    }

    @GetMapping(value = "/{slug}", produces = "text/html;charset=UTF-8")
    public String shareLanding(@PathVariable String slug) {
        PublicGreetingResponse meta = greetingService.peekMetadata(slug);
        String occasion = esc(meta.occasionName() != null ? meta.occasionName() : "Special");
        String recipient = esc(meta.recipientName() != null ? meta.recipientName() : "You");
        String sender = esc(meta.senderName() != null ? meta.senderName() : "Someone Special");
        String title = "A " + occasion + " Surprise for " + recipient;
        String desc = sender + " crafted an interactive experience for " + recipient + ". Tap to open!";
        String safeSlug = esc(slug);

        String rawBase = properties.publicBaseUrl() != null && !properties.publicBaseUrl().isBlank()
                ? properties.publicBaseUrl().replaceAll("/+$", "")
                : "http://localhost:5173";
        String baseUrl = esc(rawBase);
        String imageUrl = baseUrl + "/api/public/greetings/" + safeSlug + "/preview-card.png";
        String sharePageUrl = baseUrl + "/share/" + safeSlug;
        String targetUrl = "/g/" + safeSlug;

        return """
                <!doctype html>
                <html lang="en">
                  <head>
                    <meta charset="UTF-8" />
                    <title>%s</title>
                    <meta property="og:type" content="website" />
                    <meta property="og:url" content="%s" />
                    <meta property="og:title" content="%s" />
                    <meta property="og:description" content="%s" />
                    <meta property="og:image" content="%s" />
                    <meta property="og:image:type" content="image/png" />
                    <meta property="og:image:width" content="1200" />
                    <meta property="og:image:height" content="630" />
                    <meta name="twitter:card" content="summary_large_image" />
                    <meta name="twitter:title" content="%s" />
                    <meta name="twitter:description" content="%s" />
                    <meta name="twitter:image" content="%s" />
                    <meta http-equiv="refresh" content="0;url=%s" />
                  </head>
                  <body style="background:#0f0c14;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;">
                    <p>Opening surprise for %s... <a href="%s" style="color:#fbbf24;">Continue</a></p>
                  </body>
                </html>
                """.formatted(title, sharePageUrl, title, desc, imageUrl, title, desc, imageUrl, targetUrl, recipient, targetUrl);
    }

    private String esc(String s) {
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
