package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.service.AdminService;
import com.wishora.service.OccasionService;
import com.wishora.service.ThemeService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final OccasionService occasionService;
    private final ThemeService themeService;

    public AdminController(AdminService adminService, OccasionService occasionService, ThemeService themeService) {
        this.adminService = adminService;
        this.occasionService = occasionService;
        this.themeService = themeService;
    }

    @GetMapping("/overview")
    public AdminOverviewDto overview() {
        return adminService.getOverview();
    }

    @GetMapping("/users")
    public List<UserProfileDto> users() {
        return adminService.listUsers();
    }

    @GetMapping("/jobs")
    public List<GenerationJobDto> jobs() {
        return adminService.listRecentJobs();
    }

    @GetMapping("/payments")
    public List<PaymentDto> payments() {
        return adminService.listRecentPayments();
    }

    @GetMapping("/occasions")
    public List<OccasionDto> allOccasions() {
        return occasionService.listAll();
    }

    @PostMapping("/occasions")
    public OccasionDto createOccasion(@Valid @RequestBody CreateOccasionRequest request) {
        return occasionService.create(request);
    }

    @DeleteMapping("/occasions/{id}")
    public void deleteOccasion(@PathVariable Long id) {
        occasionService.delete(id);
    }

    @PostMapping("/themes")
    public ThemeDto createTheme(@Valid @RequestBody CreateThemeRequest request) {
        return themeService.create(request);
    }

    @DeleteMapping("/themes/{id}")
    public void deleteTheme(@PathVariable Long id) {
        themeService.delete(id);
    }
}
