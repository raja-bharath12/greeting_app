package com.wishora.controller;

import com.wishora.service.MessageLinkService;
import com.wishora.service.MessageLinkService.EntryDto;
import com.wishora.service.MessageLinkService.PublicRoomDto;
import com.wishora.service.MessageLinkService.SubmitEntryRequest;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/message-links")
public class PublicMessageLinkController {

    private final MessageLinkService service;

    public PublicMessageLinkController(MessageLinkService service) {
        this.service = service;
    }

    @GetMapping("/{slug}")
    public PublicRoomDto getPublic(
            @PathVariable String slug,
            @RequestHeader(value = "X-Message-Passcode", required = false) String passcode
    ) {
        return service.getPublicRoom(slug, passcode);
    }

    @PostMapping("/{slug}/responses")
    public EntryDto submit(
            @PathVariable String slug,
            @RequestHeader(value = "X-Message-Passcode", required = false) String passcode,
            @RequestBody SubmitEntryRequest req
    ) {
        return service.submitPublicResponse(slug, passcode, req);
    }
}
