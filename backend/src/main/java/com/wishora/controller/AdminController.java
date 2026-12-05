package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.security.AdminAuthorizationService;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.AdminService;
import com.wishora.service.OccasionService;
import com.wishora.service.ThemeService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final OccasionService occasionService;
    private final ThemeService themeService;
    private final AdminAuthorizationService adminAuthorizationService;

    public AdminController(
            AdminService adminService,
            OccasionService occasionService,
            ThemeService themeService,
            AdminAuthorizationService adminAuthorizationService
    ) {
        this.adminService = adminService;
        this.occasionService = occasionService;
        this.themeService = themeService;
        this.adminAuthorizationService = adminAuthorizationService;
    }

    @GetMapping("/overview")
    public AdminOverviewDto overview(@AuthenticationPrincipal AuthenticatedUser principal) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.getOverview();
    }

    @GetMapping("/users")
    public List<AdminUserDto> users(
            @RequestParam(required = false) String q,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.listUsers(q);
    }

    @PostMapping("/users/{id}/block")
    public AdminUserDto blockUser(
            @PathVariable Long id,
            @RequestBody(required = false) BlockActionRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.blockUser(id, request != null ? request.reason() : null, principal);
    }

    @PostMapping("/users/{id}/unblock")
    public AdminUserDto unblockUser(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.unblockUser(id);
    }

    @GetMapping("/greetings")
    public List<AdminGreetingDto> greetings(
            @RequestParam(required = false, defaultValue = "ALL") String status,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false, defaultValue = "false") boolean guestOnly,
            @RequestParam(required = false) String q,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.listGreetings(status, userId, guestOnly, q);
    }

    @PostMapping("/greetings/{id}/block")
    public AdminGreetingDto blockGreeting(
            @PathVariable Long id,
            @RequestBody(required = false) BlockActionRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.blockGreeting(id, request != null ? request.reason() : null, principal);
    }

    @PostMapping("/greetings/{id}/unblock")
    public AdminGreetingDto unblockGreeting(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.unblockGreeting(id);
    }

    @DeleteMapping("/greetings/{id}")
    public Map<String, String> deleteGreeting(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        adminService.deleteGreeting(id);
        return Map.of("status", "deleted");
    }

    @GetMapping("/jobs")
    public List<GenerationJobDto> jobs(@AuthenticationPrincipal AuthenticatedUser principal) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.listRecentJobs();
    }

    @GetMapping("/payments")
    public List<PaymentDto> payments(@AuthenticationPrincipal AuthenticatedUser principal) {
        adminAuthorizationService.assertAdmin(principal);
        return adminService.listRecentPayments();
    }

    @GetMapping("/occasions")
    public List<OccasionDto> allOccasions(@AuthenticationPrincipal AuthenticatedUser principal) {
        adminAuthorizationService.assertAdmin(principal);
        return occasionService.listAll();
    }

    @PostMapping("/occasions")
    public OccasionDto createOccasion(
            @Valid @RequestBody CreateOccasionRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return occasionService.create(request);
    }

    @DeleteMapping("/occasions/{id}")
    public void deleteOccasion(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        occasionService.delete(id);
    }

    @PostMapping("/themes")
    public ThemeDto createTheme(
            @Valid @RequestBody CreateThemeRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        return themeService.create(request);
    }

    @DeleteMapping("/themes/{id}")
    public void deleteTheme(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        adminAuthorizationService.assertAdmin(principal);
        themeService.delete(id);
    }
}
