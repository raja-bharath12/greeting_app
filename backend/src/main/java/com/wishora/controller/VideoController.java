package com.wishora.controller;

import com.wishora.dto.WishoraDtos.GenerateVideoRequest;
import com.wishora.dto.WishoraDtos.GenerationJobDto;
import com.wishora.service.VideoJobService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/videos")
public class VideoController {

    private final VideoJobService videoJobService;

    public VideoController(VideoJobService videoJobService) {
        this.videoJobService = videoJobService;
    }

    @PostMapping("/generate")
    public GenerationJobDto generate(@Valid @RequestBody GenerateVideoRequest request) {
        return videoJobService.enqueue(request);
    }

    @GetMapping("/jobs/{jobUuid}")
    public GenerationJobDto status(@PathVariable String jobUuid) {
        return videoJobService.getJob(jobUuid);
    }

    @PostMapping("/jobs/{jobUuid}/callback")
    public GenerationJobDto workerCallback(@PathVariable String jobUuid, @RequestBody Map<String, Object> body) {
        String status = String.valueOf(body.getOrDefault("status", "PROCESSING"));
        int progress = ((Number) body.getOrDefault("progress", 50)).intValue();
        String stage = String.valueOf(body.getOrDefault("stageMessage", "Rendering..."));
        String videoUrl = body.get("resultVideoUrl") != null ? String.valueOf(body.get("resultVideoUrl")) : null;
        if ("COMPLETED".equalsIgnoreCase(status)) {
            return videoJobService.completeJob(jobUuid, videoUrl, stage);
        }
        if ("FAILED".equalsIgnoreCase(status)) {
            videoJobService.failJob(jobUuid, String.valueOf(body.getOrDefault("errorMessage", "Render failed")));
            return videoJobService.getJob(jobUuid);
        }
        videoJobService.updateProgress(jobUuid, status, progress, stage);
        return videoJobService.getJob(jobUuid);
    }
}
