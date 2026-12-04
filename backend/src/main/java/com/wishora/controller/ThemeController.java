package com.wishora.controller;

import com.wishora.dto.WishoraDtos.ThemeDto;
import com.wishora.service.ThemeService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/themes")
public class ThemeController {

    private final ThemeService themeService;

    public ThemeController(ThemeService themeService) {
        this.themeService = themeService;
    }

    @GetMapping
    public List<ThemeDto> listThemes(
            @RequestParam(required = false) Long occasionId,
            @RequestParam(required = false) String emotion,
            @RequestParam(required = false) String experienceType
    ) {
        return themeService.listThemes(occasionId, emotion, experienceType);
    }

    @GetMapping("/{id}")
    public ThemeDto getTheme(@PathVariable Long id) {
        return themeService.getById(id);
    }
}
