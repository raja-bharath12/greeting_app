package com.wishora.controller;

import com.wishora.dto.WishoraDtos.MusicTrackDto;
import com.wishora.service.BuiltInMusicAudioService;
import com.wishora.service.BuiltInMusicAudioService.CachedTrackAudio;
import com.wishora.service.MusicService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/music")
public class MusicController {

    private final MusicService musicService;
    private final BuiltInMusicAudioService builtInMusicAudioService;

    public MusicController(MusicService musicService, BuiltInMusicAudioService builtInMusicAudioService) {
        this.musicService = musicService;
        this.builtInMusicAudioService = builtInMusicAudioService;
    }

    @GetMapping
    public List<MusicTrackDto> listActive() {
        return musicService.listActive();
    }

    @GetMapping("/tracks/{id}/audio")
    public ResponseEntity<Resource> streamTrackAudio(@PathVariable Long id) throws IOException {
        CachedTrackAudio audio = builtInMusicAudioService.getOrCreateTrackAudio(id);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .contentType(MediaType.parseMediaType(audio.contentType()))
                .contentLength(java.nio.file.Files.size(audio.file()))
                .body(new FileSystemResource(audio.file()));
    }
}
