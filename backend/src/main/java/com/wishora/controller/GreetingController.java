package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.GreetingService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/greetings")
public class GreetingController {

    private final GreetingService greetingService;

    public GreetingController(GreetingService greetingService) {
        this.greetingService = greetingService;
    }

    @PostMapping
    public GreetingDto create(@Valid @RequestBody SaveGreetingRequest request,
                              @AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.create(request, principal);
    }

    @PutMapping("/{id}")
    public GreetingDto update(@PathVariable Long id,
                              @Valid @RequestBody SaveGreetingRequest request,
                              @AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.update(id, request, principal);
    }

    @GetMapping("/{id}")
    public GreetingDto getById(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.getById(id, principal);
    }

    @GetMapping("/my")
    public List<GreetingDto> myGreetings(@AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.listMyGreetings(principal);
    }

    @PostMapping("/{id}/publish")
    public GreetingDto publish(@PathVariable Long id,
                               @RequestBody(required = false) PublishGreetingRequest request,
                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.publish(id, request, principal);
    }

    @PostMapping("/{id}/link-password")
    public GreetingDto updateLinkPassword(@PathVariable Long id,
                                          @RequestBody LinkPasswordRequest request,
                                          @AuthenticationPrincipal AuthenticatedUser principal) {
        return greetingService.updateLinkPassword(id, request, principal);
    }

    @PostMapping("/{id}/revoke")
    public Map<String, String> revoke(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser principal) {
        greetingService.revokeLink(id, principal);
        return Map.of("status", "revoked");
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser principal) {
        greetingService.delete(id, principal);
        return Map.of("status", "deleted");
    }

    @GetMapping("/{id}/render-manifest")
    public Map<String, Object> renderManifest(@PathVariable Long id,
                                              @AuthenticationPrincipal AuthenticatedUser principal) {
        GreetingDto g = greetingService.getById(id, principal);
        return Map.of(
                "mode", "development-interactive-cinematic",
                "greetingId", g.id(),
                "recipientName", g.recipientName(),
                "senderName", g.senderName(),
                "theme", g.themeName(),
                "durationSeconds", g.durationSeconds(),
                "resolution", g.videoResolution(),
                "aspectRatio", g.videoAspectRatio(),
                "message", "Interactive HTML5 cinematic sequence ready."
        );
    }
}
