package com.wishora.controller;

import com.wishora.entity.Greeting;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.GreetingService;
import com.wishora.service.OfflineExportService;
import com.wishora.service.OfflineExportService.FfmpegUnavailableException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
public class OfflineExportController {

    private final GreetingService greetingService;
    private final OfflineExportService offlineExportService;

    public OfflineExportController(GreetingService greetingService, OfflineExportService offlineExportService) {
        this.greetingService = greetingService;
        this.offlineExportService = offlineExportService;
    }

    // -------------------------------------------------------------------------
    // RECIPIENT / PUBLIC DOWNLOADS (/api/public/greetings/{slug}/download/...)
    // -------------------------------------------------------------------------
    @GetMapping(value = "/api/public/greetings/{slug}/download/offline.html", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<byte[]> downloadPublicHtml(
            @PathVariable String slug,
            @RequestHeader(value = "X-Greeting-Password", required = false) String headerPwd,
            @RequestParam(required = false) String password
    ) {
        Greeting g = greetingService.resolveAccessiblePublicGreeting(slug, resolvePassword(headerPwd, password));
        byte[] bytes = offlineExportService.exportInteractiveHtml(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-keepsake.html", MediaType.TEXT_HTML);
    }

    @GetMapping(value = "/api/public/greetings/{slug}/download/card.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> downloadPublicPng(
            @PathVariable String slug,
            @RequestHeader(value = "X-Greeting-Password", required = false) String headerPwd,
            @RequestParam(required = false) String password
    ) throws IOException {
        Greeting g = greetingService.resolveAccessiblePublicGreeting(slug, resolvePassword(headerPwd, password));
        byte[] bytes = offlineExportService.exportPosterPng(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-card.png", MediaType.IMAGE_PNG);
    }

    @GetMapping(value = "/api/public/greetings/{slug}/download/keepsake.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadPublicPdf(
            @PathVariable String slug,
            @RequestHeader(value = "X-Greeting-Password", required = false) String headerPwd,
            @RequestParam(required = false) String password
    ) throws IOException {
        Greeting g = greetingService.resolveAccessiblePublicGreeting(slug, resolvePassword(headerPwd, password));
        byte[] bytes = offlineExportService.exportMemoryBookPdf(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-memory-book.pdf", MediaType.APPLICATION_PDF);
    }

    @GetMapping("/api/public/greetings/{slug}/download/video.mp4")
    public ResponseEntity<?> downloadPublicVideo(
            @PathVariable String slug,
            @RequestHeader(value = "X-Greeting-Password", required = false) String headerPwd,
            @RequestParam(required = false) String password
    ) throws IOException {
        Greeting g = greetingService.resolveAccessiblePublicGreeting(slug, resolvePassword(headerPwd, password));
        return renderVideoResponse(g);
    }

    // -------------------------------------------------------------------------
    // SENDER / OWNER DOWNLOADS (/api/greetings/{id}/download/...)
    // -------------------------------------------------------------------------
    @GetMapping(value = "/api/greetings/{id}/download/offline.html", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<byte[]> downloadOwnedHtml(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        Greeting g = greetingService.resolveAccessibleOwnedGreeting(id, principal);
        byte[] bytes = offlineExportService.exportInteractiveHtml(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-keepsake.html", MediaType.TEXT_HTML);
    }

    @GetMapping(value = "/api/greetings/{id}/download/card.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> downloadOwnedPng(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) throws IOException {
        Greeting g = greetingService.resolveAccessibleOwnedGreeting(id, principal);
        byte[] bytes = offlineExportService.exportPosterPng(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-card.png", MediaType.IMAGE_PNG);
    }

    @GetMapping(value = "/api/greetings/{id}/download/keepsake.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadOwnedPdf(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) throws IOException {
        Greeting g = greetingService.resolveAccessibleOwnedGreeting(id, principal);
        byte[] bytes = offlineExportService.exportMemoryBookPdf(g);
        return attachment(bytes, offlineExportService.safeFileSlug(g) + "-memory-book.pdf", MediaType.APPLICATION_PDF);
    }

    @GetMapping("/api/greetings/{id}/download/video.mp4")
    public ResponseEntity<?> downloadOwnedVideo(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) throws IOException {
        Greeting g = greetingService.resolveAccessibleOwnedGreeting(id, principal);
        return renderVideoResponse(g);
    }

    private ResponseEntity<?> renderVideoResponse(Greeting g) throws IOException {
        try {
            byte[] bytes = offlineExportService.exportVideoMp4(g);
            return attachment(bytes, offlineExportService.safeFileSlug(g) + "-keepsake.mp4", MediaType.valueOf("video/mp4"));
        } catch (FfmpegUnavailableException ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "code", "FFMPEG_UNAVAILABLE",
                            "message", ex.getMessage()
                    ));
        }
    }

    private ResponseEntity<byte[]> attachment(byte[] bytes, String filename, MediaType mediaType) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build());
        headers.setContentLength(bytes.length);
        return new ResponseEntity<>(bytes, headers, HttpStatus.OK);
    }

    private String resolvePassword(String headerPwd, String paramPwd) {
        return (headerPwd != null && !headerPwd.isBlank()) ? headerPwd : paramPwd;
    }
}
