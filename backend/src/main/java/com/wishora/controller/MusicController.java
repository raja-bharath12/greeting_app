package com.wishora.controller;

import com.wishora.dto.WishoraDtos.MusicTrackDto;
import com.wishora.service.MusicService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/music")
public class MusicController {

    private final MusicService musicService;

    public MusicController(MusicService musicService) {
        this.musicService = musicService;
    }

    @GetMapping
    public List<MusicTrackDto> listActive() {
        return musicService.listActive();
    }
}
