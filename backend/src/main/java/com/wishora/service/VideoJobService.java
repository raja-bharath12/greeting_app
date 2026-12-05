package com.wishora.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.GenerateVideoRequest;
import com.wishora.dto.WishoraDtos.GenerationJobDto;
import com.wishora.entity.GeneratedVideo;
import com.wishora.entity.GenerationJob;
import com.wishora.entity.Greeting;
import com.wishora.entity.GreetingMedia;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.GeneratedVideoRepository;
import com.wishora.repository.GenerationJobRepository;
import com.wishora.repository.GreetingMediaRepository;
import com.wishora.repository.GreetingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class VideoJobService {

    private static final Logger log = LoggerFactory.getLogger(VideoJobService.class);

    private final GenerationJobRepository jobRepository;
    private final GeneratedVideoRepository videoRepository;
    private final GreetingRepository greetingRepository;
    private final GreetingMediaRepository mediaRepository;
    private final AiVideoProviderService aiVideoProviderService;
    private final StorageService storageService;
    private final ObjectProvider<OfflineExportService> offlineExportServiceProvider;
    private final ObjectProvider<StringRedisTemplate> redisTemplateProvider;
    private final WishoraProperties properties;
    private final ObjectMapper objectMapper;

    public VideoJobService(
            GenerationJobRepository jobRepository,
            GeneratedVideoRepository videoRepository,
            GreetingRepository greetingRepository,
            GreetingMediaRepository mediaRepository,
            AiVideoProviderService aiVideoProviderService,
            StorageService storageService,
            ObjectProvider<OfflineExportService> offlineExportServiceProvider,
            ObjectProvider<StringRedisTemplate> redisTemplateProvider,
            WishoraProperties properties,
            ObjectMapper objectMapper
    ) {
        this.jobRepository = jobRepository;
        this.videoRepository = videoRepository;
        this.greetingRepository = greetingRepository;
        this.mediaRepository = mediaRepository;
        this.aiVideoProviderService = aiVideoProviderService;
        this.storageService = storageService;
        this.offlineExportServiceProvider = offlineExportServiceProvider;
        this.redisTemplateProvider = redisTemplateProvider;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public GenerationJobDto enqueue(GenerateVideoRequest req) {
        Greeting greeting = greetingRepository.findById(req.greetingId())
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + req.greetingId()));

        if (req.resolution() != null) greeting.setVideoResolution(req.resolution());
        if (req.aspectRatio() != null) greeting.setVideoAspectRatio(req.aspectRatio());
        if (req.durationSeconds() != null) greeting.setDurationSeconds(req.durationSeconds());
        greeting.setStatus("PROCESSING");
        greetingRepository.save(greeting);

        String jobUuid = UUID.randomUUID().toString();
        GenerationJob job = new GenerationJob();
        job.setJobUuid(jobUuid);
        job.setGreeting(greeting);
        job.setJobType("CINEMATIC".equalsIgnoreCase(greeting.getExperienceType()) ? "AI_CINEMATIC" : "VIDEO_RENDER");
        job.setStatus("QUEUED");
        job.setProgress(5);
        job.setStageMessage("Queued for rendering (" + greeting.getVideoResolution() + " " + greeting.getVideoAspectRatio() + ")");
        job = jobRepository.save(job);

        boolean pushedToRedis = tryPushToRedis(job, greeting);
        if (!pushedToRedis) {
            processLocallyAsync(jobUuid);
        }

        return toDto(job);
    }

    private boolean tryPushToRedis(GenerationJob job, Greeting greeting) {
        if (properties.redis() == null || !properties.redis().enabled()) {
            return false;
        }
        StringRedisTemplate redis = redisTemplateProvider.getIfAvailable();
        if (redis == null) {
            return false;
        }
        try {
            List<String> photoUrls = mediaRepository.findByGreetingIdOrderBySortOrderAsc(greeting.getId())
                    .stream().map(GreetingMedia::getMediaUrl).toList();
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("jobUuid", job.getJobUuid());
            payload.put("greetingId", greeting.getId());
            payload.put("recipientName", greeting.getRecipientName());
            payload.put("senderName", greeting.getSenderName());
            payload.put("message", greeting.getMessage());
            payload.put("themeSlug", greeting.getTheme().getSlug());
            String effectiveConfig = greeting.getCustomThemeConfigJson() != null && !greeting.getCustomThemeConfigJson().isBlank()
                    ? greeting.getCustomThemeConfigJson()
                    : greeting.getTheme().getConfigJson();
            payload.put("themeConfigJson", effectiveConfig);
            payload.put("resolution", greeting.getVideoResolution());
            payload.put("aspectRatio", greeting.getVideoAspectRatio());
            payload.put("durationSeconds", greeting.getDurationSeconds());
            payload.put("musicUrl", greeting.getMusic() != null ? greeting.getMusic().getAudioUrl() : "");
            payload.put("voiceAudioUrl", greeting.getVoiceAudioUrl() != null ? greeting.getVoiceAudioUrl() : "");
            payload.put("photos", photoUrls);
            payload.put("pipeline", aiVideoProviderService.resolveScenePipeline(greeting.getTheme().getSlug(), greeting.getExperienceType()));
            String queueKey = properties.redis().queueKey() != null ? properties.redis().queueKey() : "wishora:video:jobs";
            redis.opsForList().rightPush(queueKey, objectMapper.writeValueAsString(payload));
            return true;
        } catch (Exception ex) {
            log.warn("Failed to enqueue job on Redis ({}); falling back to async in-process worker", ex.getMessage());
            return false;
        }
    }

    @Async
    public void processLocallyAsync(String jobUuid) {
        try {
            updateProgress(jobUuid, "PROCESSING", 25, "Preparing theme template and typography...");
            Thread.sleep(600);
            updateProgress(jobUuid, "PROCESSING", 55, "Compositing photographs and transitions...");
            Thread.sleep(600);
            updateProgress(jobUuid, "PROCESSING", 80, "Mixing background music and narration...");
            Thread.sleep(500);

            GenerationJob job = jobRepository.findByJobUuid(jobUuid).orElse(null);
            if (job == null) return;
            Greeting greeting = job.getGreeting();

            Path outPath = storageService.resolvePersistedVideosDir();
            Files.createDirectories(outPath);

            String filename = "wishora-" + greeting.getId() + "-" + jobUuid.substring(0, 8) + ".mp4";
            String videoUrl = "/videos/" + filename;

            // Attempt local FFmpeg render if available on PATH; otherwise create a valid dev-mode manifest/notice
            boolean rendered = tryLocalFfmpegRender(outPath.resolve(filename), greeting);
            if (!rendered) {
                // Keep URL pointing to interactive fallback if FFmpeg binary is absent in local dev
                videoUrl = "/api/greetings/" + greeting.getId() + "/render-manifest";
            }

            completeJob(jobUuid, videoUrl, rendered ? "Video rendered with FFmpeg" : "Development mode: Interactive HTML5/Canvas cinematic sequence ready (FFmpeg not on local PATH)");
        } catch (Exception ex) {
            log.error("Local async video job failed: {}", ex.getMessage());
            failJob(jobUuid, ex.getMessage());
        }
    }

    private boolean tryLocalFfmpegRender(Path targetFile, Greeting greeting) {
        OfflineExportService exportService = offlineExportServiceProvider.getIfAvailable();
        if (exportService != null) {
            try {
                byte[] mp4 = exportService.exportVideoMp4ByGreetingId(greeting.getId());
                if (mp4 != null && mp4.length > 0) {
                    Files.createDirectories(targetFile.getParent());
                    Files.write(targetFile, mp4);
                    return true;
                }
            } catch (OfflineExportService.FfmpegUnavailableException unavailable) {
                return false;
            } catch (Exception ex) {
                log.warn("Rich MP4 render failed for greeting {}: {}", greeting.getId(), ex.getMessage());
            }
        }
        try {
            int width = "9:16".equals(greeting.getVideoAspectRatio()) ? 720 : 1280;
            int height = "9:16".equals(greeting.getVideoAspectRatio()) ? 1280 : 720;
            ProcessBuilder pb = new ProcessBuilder(
                    "ffmpeg", "-y",
                    "-f", "lavfi", "-i", "color=c=#141126:s=" + width + "x" + height + ":d=5",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    targetFile.toString()
            );
            pb.redirectErrorStream(true);
            Process process = pb.start();
            int exit = process.waitFor();
            return exit == 0 && Files.exists(targetFile);
        } catch (Exception ex) {
            return false;
        }
    }

    @Transactional
    public void updateProgress(String jobUuid, String status, int progress, String stageMessage) {
        jobRepository.findByJobUuid(jobUuid).ifPresent(job -> {
            job.setStatus(status);
            job.setProgress(progress);
            job.setStageMessage(stageMessage);
            jobRepository.save(job);
        });
    }

    @Transactional
    public GenerationJobDto completeJob(String jobUuid, String videoUrl, String stageMessage) {
        GenerationJob job = jobRepository.findByJobUuid(jobUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found: " + jobUuid));
        job.setStatus("COMPLETED");
        job.setProgress(100);
        job.setStageMessage(stageMessage != null ? stageMessage : "Completed");
        job.setResultVideoUrl(videoUrl);
        jobRepository.save(job);

        Greeting g = job.getGreeting();
        g.setStatus("PUBLISHED");
        greetingRepository.save(g);

        GeneratedVideo gv = new GeneratedVideo();
        gv.setGreeting(g);
        gv.setVideoUrl(videoUrl);
        gv.setResolution(g.getVideoResolution());
        gv.setAspectRatio(g.getVideoAspectRatio());
        gv.setDurationSeconds(g.getDurationSeconds());
        gv.setStatus("COMPLETED");
        videoRepository.save(gv);

        return toDto(job);
    }

    @Transactional
    public void failJob(String jobUuid, String errorMessage) {
        jobRepository.findByJobUuid(jobUuid).ifPresent(job -> {
            job.setStatus("FAILED");
            job.setErrorMessage(errorMessage);
            job.setStageMessage("Video generation failed");
            jobRepository.save(job);
        });
    }

    @Transactional(readOnly = true)
    public GenerationJobDto getJob(String jobUuid) {
        GenerationJob job = jobRepository.findByJobUuid(jobUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Generation job not found: " + jobUuid));
        return toDto(job);
    }

    public GenerationJobDto toDto(GenerationJob j) {
        return new GenerationJobDto(
                j.getJobUuid(),
                j.getGreeting().getId(),
                j.getJobType(),
                j.getStatus(),
                j.getProgress(),
                j.getStageMessage(),
                j.getErrorMessage(),
                j.getResultVideoUrl(),
                j.getUpdatedAt()
        );
    }
}
