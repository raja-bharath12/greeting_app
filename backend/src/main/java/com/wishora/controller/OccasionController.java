package com.wishora.controller;

import com.wishora.dto.WishoraDtos.OccasionDto;
import com.wishora.service.OccasionService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/occasions")
public class OccasionController {

    private final OccasionService occasionService;

    public OccasionController(OccasionService occasionService) {
        this.occasionService = occasionService;
    }

    @GetMapping
    public List<OccasionDto> listActive() {
        return occasionService.listActive();
    }
}
