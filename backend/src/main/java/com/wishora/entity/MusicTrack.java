package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "music_tracks")
public class MusicTrack {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(length = 120)
    private String artist;

    @Column(length = 64)
    private String mood;

    @Column(name = "occasion_tag", length = 64)
    private String occasionTag;

    @Column(name = "duration_seconds", nullable = false)
    private Integer durationSeconds = 30;

    @Column(name = "audio_url", nullable = false, length = 512)
    private String audioUrl;

    @Column(name = "license_type", nullable = false, length = 64)
    private String licenseType = "ROYALTY_FREE";

    @Column(name = "is_premium", nullable = false)
    private Boolean isPremium = false;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getArtist() { return artist; }
    public void setArtist(String artist) { this.artist = artist; }
    public String getMood() { return mood; }
    public void setMood(String mood) { this.mood = mood; }
    public String getOccasionTag() { return occasionTag; }
    public void setOccasionTag(String occasionTag) { this.occasionTag = occasionTag; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
    public String getAudioUrl() { return audioUrl; }
    public void setAudioUrl(String audioUrl) { this.audioUrl = audioUrl; }
    public String getLicenseType() { return licenseType; }
    public void setLicenseType(String licenseType) { this.licenseType = licenseType; }
    public Boolean getIsPremium() { return isPremium; }
    public void setIsPremium(Boolean isPremium) { this.isPremium = isPremium; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
