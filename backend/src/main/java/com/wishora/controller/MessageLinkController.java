package com.wishora.controller;

import com.wishora.security.AuthenticatedUser;
import com.wishora.service.MessageLinkService;
import com.wishora.service.MessageLinkService.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/message-links")
public class MessageLinkController {

    private final MessageLinkService service;

    public MessageLinkController(MessageLinkService service) {
        this.service = service;
    }

    @GetMapping
    public List<RoomSummaryDto> listMy(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.listMyRooms(user);
    }

    @PostMapping
    public RoomSummaryDto create(@RequestBody CreateRoomRequest req, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.createRoom(req, user);
    }

    @GetMapping("/{id}")
    public RoomDetailDto detail(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.getMyRoomDetail(id, user);
    }

    @PutMapping("/{id}")
    public RoomSummaryDto update(@PathVariable Long id, @RequestBody UpdateRoomRequest req, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.updateRoom(id, req, user);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser user) {
        service.deleteRoom(id, user);
        return Map.of("status", "deleted");
    }

    @PostMapping("/entries/{entryId}/reply")
    public EntryDto reply(@PathVariable Long entryId, @RequestBody ReplyRequest req, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.replyToEntry(entryId, req, user);
    }

    @PatchMapping("/entries/{entryId}")
    public EntryDto moderate(@PathVariable Long entryId, @RequestBody ModerateEntryRequest req, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.moderateEntry(entryId, req, user);
    }

    @DeleteMapping("/entries/{entryId}")
    public Map<String, String> deleteEntry(@PathVariable Long entryId, @AuthenticationPrincipal AuthenticatedUser user) {
        service.deleteEntry(entryId, user);
        return Map.of("status", "deleted");
    }
}
