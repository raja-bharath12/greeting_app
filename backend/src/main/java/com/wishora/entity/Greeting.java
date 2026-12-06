package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "greetings", indexes = {
        @Index(name = "idx_greetings_user", columnList = "user_id"),
        @Index(name = "idx_greetings_public_id", columnList = "public_id")
})
public class Greeting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 64)
    private String publicId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "occasion_id", nullable = false)
    private Occasion occasion;

    @Column(name = "custom_occasion_name", length = 120)
    private String customOccasionName;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "theme_id", nullable = false)
    private Theme theme;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "music_id")
    private MusicTrack music;

    @Column(name = "recipient_name", nullable = false, length = 120)
    private String recipientName;

    @Column(name = "sender_name", nullable = false, length = 120)
    private String senderName;

    @Column(length = 80)
    private String relationship;

    @Column(length = 60)
    private String tone;

    @Column(nullable = false, length = 40)
    private String language = "English";

    @Column(length = 40)
    private String emotion;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "secret_message", columnDefinition = "TEXT")
    private String secretMessage;

    @Column(name = "surprise_reveal_type", nullable = false, length = 40)
    private String surpriseRevealType = "GIFT_BOX";

    @Column(name = "experience_type", nullable = false, length = 32)
    private String experienceType = "INTERACTIVE";

    @Column(name = "voice_narration_enabled", nullable = false)
    private Boolean voiceNarrationEnabled = false;

    @Column(name = "voice_id", length = 80)
    private String voiceId;

    @Column(name = "voice_audio_url", length = 512)
    private String voiceAudioUrl;

    @Column(name = "custom_voice_url", length = 512)
    private String customVoiceUrl;

    @Column(name = "custom_music_url", length = 512)
    private String customMusicUrl;

    @Column(name = "custom_music_title", length = 160)
    private String customMusicTitle;

    @Column(name = "music_start_sec")
    private Double musicStartSec = 0.0;

    @Column(name = "music_duration_sec")
    private Double musicDurationSec = 0.0;

    @Column(name = "video_resolution", nullable = false, length = 16)
    private String videoResolution = "1080p";

    @Column(name = "video_aspect_ratio", nullable = false, length = 16)
    private String videoAspectRatio = "16:9";

    @Column(name = "duration_seconds", nullable = false)
    private Integer durationSeconds = 30;

    @Column(nullable = false, length = 32)
    private String status = "DRAFT";

    @Column(name = "scheduled_at")
    private Instant scheduledAt;

    @Column(name = "custom_theme_config_json", columnDefinition = "TEXT")
    private String customThemeConfigJson;

    @Column(name = "chapters_json", columnDefinition = "TEXT")
    private String chaptersJson;

    @Column(name = "stickers_json", columnDefinition = "TEXT")
    private String stickersJson;

    @Column(name = "event_config_json", columnDefinition = "TEXT")
    private String eventConfigJson;

    @Column(name = "gift_config_json", columnDefinition = "TEXT")
    private String giftConfigJson;

    @Column(name = "blocked")
    private Boolean blocked = false;

    @Column(name = "blocked_reason", length = 255)
    private String blockedReason;

    @Column(name = "blocked_at")
    private Instant blockedAt;

    @Column(name = "blocked_by", length = 180)
    private String blockedBy;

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
    public String getPublicId() { return publicId; }
    public void setPublicId(String publicId) { this.publicId = publicId; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Occasion getOccasion() { return occasion; }
    public void setOccasion(Occasion occasion) { this.occasion = occasion; }
    public String getCustomOccasionName() { return customOccasionName; }
    public void setCustomOccasionName(String customOccasionName) { this.customOccasionName = customOccasionName; }
    public String resolveOccasionName(String fallback) {
        if (customOccasionName != null && !customOccasionName.isBlank()) {
            return customOccasionName.trim();
        }
        return occasion != null ? occasion.getName() : fallback;
    }
    public Theme getTheme() { return theme; }
    public void setTheme(Theme theme) { this.theme = theme; }
    public MusicTrack getMusic() { return music; }
    public void setMusic(MusicTrack music) { this.music = music; }
    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public String getRelationship() { return relationship; }
    public void setRelationship(String relationship) { this.relationship = relationship; }
    public String getTone() { return tone; }
    public void setTone(String tone) { this.tone = tone; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getEmotion() { return emotion; }
    public void setEmotion(String emotion) { this.emotion = emotion; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getSecretMessage() { return secretMessage; }
    public void setSecretMessage(String secretMessage) { this.secretMessage = secretMessage; }
    public String getSurpriseRevealType() { return surpriseRevealType; }
    public void setSurpriseRevealType(String surpriseRevealType) { this.surpriseRevealType = surpriseRevealType; }
    public String getExperienceType() { return experienceType; }
    public void setExperienceType(String experienceType) { this.experienceType = experienceType; }
    public Boolean getVoiceNarrationEnabled() { return voiceNarrationEnabled; }
    public void setVoiceNarrationEnabled(Boolean voiceNarrationEnabled) { this.voiceNarrationEnabled = voiceNarrationEnabled; }
    public String getVoiceId() { return voiceId; }
    public void setVoiceId(String voiceId) { this.voiceId = voiceId; }
    public String getVoiceAudioUrl() { return voiceAudioUrl; }
    public void setVoiceAudioUrl(String voiceAudioUrl) { this.voiceAudioUrl = voiceAudioUrl; }
    public String getCustomVoiceUrl() { return customVoiceUrl; }
    public void setCustomVoiceUrl(String customVoiceUrl) { this.customVoiceUrl = customVoiceUrl; }
    public String getCustomMusicUrl() { return customMusicUrl; }
    public void setCustomMusicUrl(String customMusicUrl) { this.customMusicUrl = customMusicUrl; }
    public String getCustomMusicTitle() { return customMusicTitle; }
    public void setCustomMusicTitle(String customMusicTitle) { this.customMusicTitle = customMusicTitle; }
    public Double getMusicStartSec() { return musicStartSec; }
    public void setMusicStartSec(Double musicStartSec) { this.musicStartSec = musicStartSec; }
    public Double getMusicDurationSec() { return musicDurationSec; }
    public void setMusicDurationSec(Double musicDurationSec) { this.musicDurationSec = musicDurationSec; }
    public String getVideoResolution() { return videoResolution; }
    public void setVideoResolution(String videoResolution) { this.videoResolution = videoResolution; }
    public String getVideoAspectRatio() { return videoAspectRatio; }
    public void setVideoAspectRatio(String videoAspectRatio) { this.videoAspectRatio = videoAspectRatio; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(Instant scheduledAt) { this.scheduledAt = scheduledAt; }
    public String getCustomThemeConfigJson() { return customThemeConfigJson; }
    public void setCustomThemeConfigJson(String customThemeConfigJson) { this.customThemeConfigJson = customThemeConfigJson; }
    public String getChaptersJson() { return chaptersJson; }
    public void setChaptersJson(String chaptersJson) { this.chaptersJson = chaptersJson; }
    public String getStickersJson() { return stickersJson; }
    public void setStickersJson(String stickersJson) { this.stickersJson = stickersJson; }
    public String getEventConfigJson() { return eventConfigJson; }
    public void setEventConfigJson(String eventConfigJson) { this.eventConfigJson = eventConfigJson; }
    public String getGiftConfigJson() { return giftConfigJson; }
    public void setGiftConfigJson(String giftConfigJson) { this.giftConfigJson = giftConfigJson; }
    public boolean isBlocked() { return Boolean.TRUE.equals(blocked); }
    public Boolean getBlocked() { return Boolean.TRUE.equals(blocked); }
    public void setBlocked(Boolean blocked) { this.blocked = Boolean.TRUE.equals(blocked); }
    public String getBlockedReason() { return blockedReason; }
    public void setBlockedReason(String blockedReason) { this.blockedReason = blockedReason; }
    public Instant getBlockedAt() { return blockedAt; }
    public void setBlockedAt(Instant blockedAt) { this.blockedAt = blockedAt; }
    public String getBlockedBy() { return blockedBy; }
    public void setBlockedBy(String blockedBy) { this.blockedBy = blockedBy; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
