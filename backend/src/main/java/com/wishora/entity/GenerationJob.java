package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "generation_jobs", indexes = {
        @Index(name = "idx_generation_jobs_uuid", columnList = "job_uuid")
})
public class GenerationJob {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_uuid", nullable = false, unique = true, length = 64)
    private String jobUuid;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "greeting_id", nullable = false)
    private Greeting greeting;

    @Column(name = "job_type", nullable = false, length = 32)
    private String jobType = "VIDEO_RENDER";

    @Column(nullable = false, length = 32)
    private String status = "QUEUED";

    @Column(nullable = false)
    private Integer progress = 0;

    @Column(name = "stage_message", length = 255)
    private String stageMessage;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "result_video_url", length = 512)
    private String resultVideoUrl;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getJobUuid() { return jobUuid; }
    public void setJobUuid(String jobUuid) { this.jobUuid = jobUuid; }
    public Greeting getGreeting() { return greeting; }
    public void setGreeting(Greeting greeting) { this.greeting = greeting; }
    public String getJobType() { return jobType; }
    public void setJobType(String jobType) { this.jobType = jobType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getProgress() { return progress; }
    public void setProgress(Integer progress) { this.progress = progress; }
    public String getStageMessage() { return stageMessage; }
    public void setStageMessage(String stageMessage) { this.stageMessage = stageMessage; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public String getResultVideoUrl() { return resultVideoUrl; }
    public void setResultVideoUrl(String resultVideoUrl) { this.resultVideoUrl = resultVideoUrl; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
