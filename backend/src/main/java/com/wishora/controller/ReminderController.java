package com.wishora.controller;

import com.wishora.dto.WishoraDtos.CreateSavedDateRequest;
import com.wishora.dto.WishoraDtos.SavedDateDto;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.ReminderService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderService reminderService;

    public ReminderController(ReminderService reminderService) {
        this.reminderService = reminderService;
    }

    @GetMapping
    public List<SavedDateDto> list(@AuthenticationPrincipal AuthenticatedUser principal) {
        return reminderService.listMine(principal);
    }

    @PostMapping
    public SavedDateDto create(@Valid @RequestBody CreateSavedDateRequest request,
                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return reminderService.create(request, principal);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(@PathVariable Long id,
                                      @AuthenticationPrincipal AuthenticatedUser principal) {
        reminderService.delete(id, principal);
        return Map.of("status", "deleted");
    }
}
