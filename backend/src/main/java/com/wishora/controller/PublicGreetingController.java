package com.wishora.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.service.GreetingService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.imageio.ImageIO;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/public/greetings")
public class PublicGreetingController {

    private final GreetingService greetingService;
    private final ObjectMapper objectMapper;

    public PublicGreetingController(GreetingService greetingService, ObjectMapper objectMapper) {
        this.greetingService = greetingService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/{slug}")
    public PublicGreetingResponse view(@PathVariable String slug,
                                       @RequestParam(required = false) String password,
                                       @RequestParam(defaultValue = "true") boolean countOpen) {
        return greetingService.viewPublic(slug, password, countOpen);
    }

    @PostMapping("/{slug}/unlock")
    public PublicGreetingResponse unlock(@PathVariable String slug,
                                         @RequestBody UnlockGreetingRequest request,
                                         @RequestParam(defaultValue = "true") boolean countOpen) {
        return greetingService.viewPublic(slug, request != null ? request.password() : null, countOpen);
    }

    @PostMapping("/{slug}/open")
    public GreetingOpenDto recordOpen(@PathVariable String slug,
                                      @Valid @RequestBody RecordGreetingOpenRequest request) {
        return greetingService.recordOpen(slug, request);
    }

    @PostMapping("/{slug}/reactions")
    public GreetingReactionDto react(@PathVariable String slug,
                                     @Valid @RequestBody CreateReactionRequest request) {
        return greetingService.addReaction(slug, request);
    }

    @PostMapping("/{slug}/rsvp")
    public GreetingRsvpDto rsvp(@PathVariable String slug,
                                @Valid @RequestBody CreateRsvpRequest request) {
        return greetingService.addRsvp(slug, request);
    }

    @GetMapping(value = "/{slug}/preview-card.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> previewCardPng(@PathVariable String slug) throws IOException {
        ThemeCardPalette palette = resolvePalette(greetingService.peekMetadata(slug));

        int width = 1200;
        int height = 630;
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = image.createGraphics();
        try {
            g2d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2d.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

            Color bg = parseHexColor(palette.bg, new Color(15, 12, 20));
            Color accent = parseHexColor(palette.accent, new Color(212, 175, 55));
            Color secondary = parseHexColor(palette.secondary, new Color(245, 158, 11));
            boolean lightBg = (0.299 * bg.getRed() + 0.587 * bg.getGreen() + 0.114 * bg.getBlue()) / 255.0 > 0.62;

            Color bgCorner = blendColor(bg, secondary, 0.24f);
            g2d.setPaint(new GradientPaint(0, 0, bg, width, height, bgCorner));
            g2d.fillRect(0, 0, width, height);

            // Soft translucent ambient glows in corners
            g2d.setColor(withAlpha(accent, 42));
            g2d.fillOval(-90, -90, 380, 380);
            g2d.setColor(withAlpha(secondary, 38));
            g2d.fillOval(width - 310, height - 310, 420, 420);

            // Outer & inner decorative frame
            g2d.setStroke(new BasicStroke(4f));
            g2d.setColor(withAlpha(accent, 190));
            g2d.draw(new RoundRectangle2D.Double(36, 36, width - 72, height - 72, 36, 36));
            g2d.setStroke(new BasicStroke(1.5f));
            g2d.setColor(withAlpha(secondary, 110));
            g2d.draw(new RoundRectangle2D.Double(52, 52, width - 104, height - 104, 24, 24));

            // Corner sparkle dots
            g2d.setColor(withAlpha(accent, 170));
            g2d.fillOval(92, 92, 10, 10);
            g2d.fillOval(width - 102, 92, 10, 10);
            g2d.fillOval(92, height - 102, 10, 10);
            g2d.fillOval(width - 102, height - 102, 10, 10);

            // Occasion pill
            g2d.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 24));
            drawCenteredText(g2d, palette.occasion, width, 185, accent);

            // Headline "For <Recipient>"
            String headline = "For " + palette.recipient;
            int headlineSize = headline.length() > 18 ? 54 : 74;
            g2d.setFont(new Font(Font.SERIF, Font.BOLD, headlineSize));
            Color primaryInk = lightBg ? new Color(15, 23, 42) : Color.WHITE;
            drawCenteredText(g2d, headline, width, 315, primaryInk);

            // Subtitle with sender name
            String subtitle = "Tap to open your interactive surprise from " + palette.sender;
            g2d.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 28));
            Color mutedInk = lightBg ? new Color(51, 65, 85) : new Color(226, 232, 240);
            drawCenteredText(g2d, subtitle, width, 405, mutedInk);

            // Subtle interactive CTA badge
            g2d.setColor(withAlpha(accent, 45));
            g2d.fill(new RoundRectangle2D.Double(445, 458, 310, 54, 28, 28));
            g2d.setColor(withAlpha(accent, 185));
            g2d.setStroke(new BasicStroke(2f));
            g2d.draw(new RoundRectangle2D.Double(445, 458, 310, 54, 28, 28));
            g2d.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 20));
            drawCenteredText(g2d, "OPEN INTERACTIVE CARD", width, 492, lightBg ? primaryInk : accent);
        } finally {
            g2d.dispose();
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(image, "png", baos);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic())
                .contentType(MediaType.IMAGE_PNG)
                .body(baos.toByteArray());
    }

    @GetMapping(value = "/{slug}/preview-card.svg", produces = "image/svg+xml")
    public String previewCardSvg(@PathVariable String slug) {
        ThemeCardPalette palette = resolvePalette(greetingService.peekMetadata(slug));

        return """
                <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
                  <rect width="1200" height="630" fill="%s"/>
                  <rect x="36" y="36" width="1128" height="558" rx="28" fill="none" stroke="%s" stroke-width="4" opacity="0.75"/>
                  <text x="600" y="185" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="bold" letter-spacing="8" fill="%s">%s</text>
                  <text x="600" y="315" text-anchor="middle" font-family="Georgia, serif" font-size="76" font-weight="bold" fill="#ffffff">For %s</text>
                  <text x="600" y="405" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#e2e8f0">Tap to open your interactive surprise from %s</text>
                </svg>
                """.formatted(
                escapeXml(palette.bg),
                escapeXml(palette.accent),
                escapeXml(palette.accent),
                escapeXml(palette.occasion),
                escapeXml(palette.recipient),
                escapeXml(palette.sender)
        );
    }

    private ThemeCardPalette resolvePalette(PublicGreetingResponse meta) {
        String bg = "#0f0c14";
        String accent = "#d4af37";
        String secondary = "#f59e0b";
        try {
            if (meta.themeConfigJson() != null) {
                JsonNode node = objectMapper.readTree(meta.themeConfigJson());
                if (node.hasNonNull("bg")) bg = node.get("bg").asText();
                if (node.hasNonNull("accent")) accent = node.get("accent").asText();
                if (node.hasNonNull("secondary")) secondary = node.get("secondary").asText();
            }
        } catch (Exception ignored) {
        }
        String occasion = meta.occasionName() != null ? meta.occasionName().toUpperCase() : "CELEBRATION";
        String recipient = meta.recipientName() != null ? meta.recipientName() : "You";
        String sender = meta.senderName() != null ? meta.senderName() : "Someone Special";
        return new ThemeCardPalette(bg, accent, secondary, occasion, recipient, sender);
    }

    private void drawCenteredText(Graphics2D g2d, String text, int canvasWidth, int y, Color color) {
        g2d.setColor(color);
        FontMetrics fm = g2d.getFontMetrics();
        int x = Math.max(48, (canvasWidth - fm.stringWidth(text)) / 2);
        g2d.drawString(text, x, y);
    }

    private Color parseHexColor(String hex, Color fallback) {
        if (hex == null) return fallback;
        String cleaned = hex.trim();
        if (!cleaned.startsWith("#") || cleaned.length() != 7) return fallback;
        try {
            return Color.decode(cleaned);
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    private Color withAlpha(Color c, int alpha) {
        return new Color(c.getRed(), c.getGreen(), c.getBlue(), Math.max(0, Math.min(255, alpha)));
    }

    private Color blendColor(Color a, Color b, float ratio) {
        float inv = 1.0f - ratio;
        return new Color(
                Math.round(a.getRed() * inv + b.getRed() * ratio),
                Math.round(a.getGreen() * inv + b.getGreen() * ratio),
                Math.round(a.getBlue() * inv + b.getBlue() * ratio)
        );
    }

    private String escapeXml(String s) {
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private record ThemeCardPalette(
            String bg,
            String accent,
            String secondary,
            String occasion,
            String recipient,
            String sender
    ) {}
}
