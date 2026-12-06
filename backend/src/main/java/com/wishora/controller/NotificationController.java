package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.NotificationService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(
            @AuthenticationPrincipal AuthenticatedUser principal,
            HttpServletResponse response
    ) {
        response.setHeader("X-Accel-Buffering", "no");
        response.setHeader("Cache-Control", "no-cache, no-transform");
        return notificationService.subscribe(principal);
    }

    @GetMapping
    public NotificationInboxDto getInbox(@AuthenticationPrincipal AuthenticatedUser principal) {
        return notificationService.getInbox(principal);
    }

    @PostMapping("/mark-read")
    public NotificationInboxDto markRead(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @RequestBody(required = false) MarkNotificationsReadRequest req
    ) {
        Long greetingId = req != null ? req.greetingId() : null;
        String eventId = req != null ? req.eventId() : null;
        return notificationService.markAsRead(principal, greetingId, eventId);
    }
}
