package com.wishora.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class WishoraDtos {

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters") String name,
            @NotBlank @Email(message = "Please enter a valid email address") String email,
            @NotBlank @Size(min = 8, max = 100, message = "Password must be at least 8 characters") String password
    ) {}
    public record FirebaseLoginRequest(@NotBlank String idToken) {}
    public record GoogleAuthRequest(
            @NotBlank @Email(message = "Please enter a valid Google email") String email,
            @NotBlank @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters") String name,
            String avatarUrl,
            String idToken
    ) {}
    public record ForgotPasswordRequest(
            @NotBlank @Email(message = "Please enter a valid email address") String email
    ) {}
    public record ForgotPasswordResponse(
            String status,
            String message,
            String mode,
            String devResetCode,
            Integer expiresInMinutes
    ) {}
    public record ResetPasswordRequest(
            @NotBlank @Email(message = "Please enter a valid email address") String email,
            @NotBlank(message = "Please enter the verification code") String code,
            @NotBlank @Size(min = 8, max = 100, message = "New password must be at least 8 characters") String newPassword
    ) {}
    public record AuthConfigDto(
            boolean firebaseEnabled,
            boolean googleDevEnabled,
            String environment
    ) {}
    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters") String name,
            String avatarUrl
    ) {}
    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100, message = "New password must be at least 8 characters") String newPassword
    ) {}
    public record ClaimGuestRequest(List<String> slugs) {}
    public record UserProfileDto(Long id, String name, String email, String role, String avatarUrl, String subscriptionPlan) {}
    public record AuthResponse(String token, UserProfileDto user, String mode) {}

    public record OccasionDto(
            Long id, String slug, String name, String description, String category,
            String previewImageUrl, String iconName, Integer displayOrder, Boolean isActive, long themeCount
    ) {}

    public record CreateOccasionRequest(
            @NotBlank String slug, @NotBlank String name, String description,
            @NotBlank String category, String previewImageUrl, String iconName, Integer displayOrder
    ) {}

    public record ThemeDto(
            Long id, Long occasionId, String occasionSlug, String occasionName, String slug, String name, String description,
            String emotionTag, String experienceType, String previewImageUrl, Boolean isPremium,
            Integer priceInr, Long recommendedMusicId, String configJson, Boolean isActive
    ) {}

    public record CreateThemeRequest(
            @NotNull Long occasionId, @NotBlank String slug, @NotBlank String name, String description,
            String emotionTag, String experienceType, String previewImageUrl, Boolean isPremium,
            Integer priceInr, Long recommendedMusicId, @NotBlank String configJson
    ) {}

    public record MusicTrackDto(
            Long id, String title, String artist, String mood, String occasionTag,
            Integer durationSeconds, String audioUrl, String licenseType, Boolean isPremium, Boolean isActive
    ) {}

    public record MediaItemDto(
            Long id, String mediaType, String mediaUrl, String caption, Integer sortOrder, Long fileSizeBytes, String mimeType,
            String filterPreset, String frameStyle, String stickerTag
    ) {}

    public record GreetingReactionDto(
            Long id, String emoji, String reactorName, String replyMessage, Instant createdAt
    ) {}

    public record CreateReactionRequest(
            @NotBlank String emoji, String reactorName, String replyMessage
    ) {}

    public record GreetingRsvpDto(
            Long id, String guestName, String attending, Integer guestCount, String note, Instant createdAt
    ) {}

    public record CreateRsvpRequest(
            @NotBlank String guestName, @NotBlank String attending, Integer guestCount, String note
    ) {}

    public record RecordGreetingOpenRequest(
            @NotBlank(message = "Please enter your name before opening.")
            @Size(max = 120, message = "Name must be 120 characters or less.")
            String viewerName,
            String password
    ) {}

    public record GreetingOpenDto(
            Long id, String viewerName, Instant openedAt
    ) {}

    public record SavedDateDto(
            Long id, String personName, String relationship, String occasionName,
            String celebrationDate, Integer remindDaysBefore, String notes, long daysUntil, boolean reminderActive
    ) {}

    public record CreateSavedDateRequest(
            @NotBlank String personName, String relationship, @NotBlank String occasionName,
            @NotBlank String celebrationDate, Integer remindDaysBefore, String notes
    ) {}

    public record SaveGreetingRequest(
            @NotNull Long occasionId,
            @NotNull Long themeId,
            Long musicId,
            @NotBlank String recipientName,
            @NotBlank String senderName,
            String relationship,
            String tone,
            String language,
            String emotion,
            @NotBlank String message,
            String secretMessage,
            String surpriseRevealType,
            String experienceType,
            Boolean voiceNarrationEnabled,
            String voiceId,
            String voiceAudioUrl,
            String customVoiceUrl,
            String videoResolution,
            String videoAspectRatio,
            Integer durationSeconds,
            Instant scheduledAt,
            List<MediaItemInput> media,
            String customThemeConfigJson,
            String chaptersJson,
            String stickersJson,
            String eventConfigJson,
            String giftConfigJson,
            String customMusicUrl,
            String customMusicTitle,
            Double musicStartSec,
            Double musicDurationSec,
            String customOccasionName
    ) {}

    public record MediaItemInput(
            String mediaType, String mediaUrl, String storageKey, String caption, Integer sortOrder,
            Long fileSizeBytes, String mimeType, String filterPreset, String frameStyle, String stickerTag
    ) {}

    public record PublishGreetingRequest(
            Boolean isPublic,
            String password,
            Instant expiresAt,
            String customSlug,
            Integer expireAfterOpenMinutes
    ) {}

    public record LinkPasswordRequest(
            Boolean enabled,
            String password
    ) {}

    public record SharedLinkDto(
            String slug, String shareUrl, Boolean isPublic, Boolean passwordProtected,
            Instant expiresAt, Boolean revoked, Long openCount, Instant firstOpenedAt, Instant lastOpenedAt,
            Integer expireAfterOpenMinutes
    ) {}

    public record GreetingDto(
            Long id, String publicId, Long occasionId, String occasionSlug, String occasionName, Long themeId, String themeName,
            String themeConfigJson, String customThemeConfigJson, Long musicId, String musicTitle, String musicAudioUrl,
            String recipientName, String senderName, String relationship, String tone, String language,
            String emotion, String message, String secretMessage, String surpriseRevealType,
            String experienceType, Boolean voiceNarrationEnabled, String voiceId, String voiceAudioUrl,
            String customVoiceUrl, String videoResolution, String videoAspectRatio, Integer durationSeconds,
            String status, Instant scheduledAt, Instant createdAt, Instant updatedAt,
            List<MediaItemDto> media, SharedLinkDto sharedLink, String videoUrl,
            String chaptersJson, String stickersJson, List<GreetingReactionDto> reactions,
            String eventConfigJson, String giftConfigJson, List<GreetingRsvpDto> rsvps,
            String customMusicUrl, String customMusicTitle, Double musicStartSec, Double musicDurationSec,
            Boolean blocked, String blockedReason, Instant blockedAt,
            List<GreetingOpenDto> opens
    ) {}

    public record PublicGreetingResponse(
            String slug, String status, boolean passwordRequired, boolean locked,
            String recipientName, String senderName, String relationship, String language,
            String occasionSlug, String occasionName, String themeName, String themeConfigJson, String customThemeConfigJson,
            String message, String secretMessage, String surpriseRevealType, String experienceType,
            String musicTitle, String musicAudioUrl, String voiceId, String voiceAudioUrl, String customVoiceUrl,
            String videoUrl, List<MediaItemDto> media, Instant scheduledAt,
            String chaptersJson, String stickersJson, List<GreetingReactionDto> reactions,
            String eventConfigJson, String giftConfigJson, List<GreetingRsvpDto> rsvps,
            String customMusicUrl, String customMusicTitle, Double musicStartSec, Double musicDurationSec,
            Boolean voiceNarrationEnabled,
            Instant expiresAt, Integer expireAfterOpenMinutes
    ) {}

    public record UnlockGreetingRequest(String password) {}

    public record AiMessageRequest(
            @NotBlank String occasion,
            @NotBlank String recipientName,
            String senderName,
            String relationship,
            String tone,
            String language,
            String length,
            String action, // generate, rewrite, translate
            String existingMessage
    ) {}

    public record AiMessageResponse(String message, String provider, String mode, String language, String tone) {}

    public record AiDesignSuggestRequest(
            @NotBlank String occasion,
            String emotion,
            String relationship,
            String tone,
            String language,
            String recipientName,
            String senderName
    ) {}

    public record AiDesignSuggestResponse(
            Long recommendedThemeId,
            String recommendedThemeName,
            String themeConfigJson,
            String suggestedRevealType,
            String suggestedMessage,
            String suggestedSecretMessage,
            List<String> captionIdeas,
            String provider,
            String mode
    ) {}

    public record VoicePresetDto(
            String id,
            String name,
            String language,
            String langCode,
            String gender,
            String description
    ) {}

    public record AiVoiceRequest(
            @NotBlank String text,
            String voiceId,
            String language,
            String gender
    ) {}

    public record AiVoiceResponse(String audioUrl, String voiceId, String provider, String mode, String note) {}

    public record GenerateVideoRequest(
            @NotNull Long greetingId,
            String resolution,
            String aspectRatio,
            Integer durationSeconds
    ) {}

    public record GenerationJobDto(
            String jobUuid, Long greetingId, String jobType, String status,
            Integer progress, String stageMessage, String errorMessage, String resultVideoUrl, Instant updatedAt
    ) {}

    public record CreateOrderRequest(@NotBlank String planType, Long greetingId) {}
    public record CreateOrderResponse(String orderId, Integer amountInr, String currency, String planType, String keyId, String mode) {}
    public record VerifyPaymentRequest(@NotBlank String orderId, @NotBlank String paymentId, @NotBlank String signature) {}
    public record PaymentDto(Long id, String razorpayOrderId, String razorpayPaymentId, Integer amountInr, String planType, String paymentStatus, Instant createdAt) {}

    public record AdminOverviewDto(
            long totalUsers, long totalGreetings, long totalThemes, long totalOccasions,
            long totalJobs, long totalPayments, Map<String, Object> integrationModes,
            long activeGreetings, long blockedGreetings, long blockedUsers, long totalOpens
    ) {}

    public record BlockActionRequest(String reason) {}

    public record AdminUserDto(
            Long id, String name, String email, String role, String avatarUrl, String subscriptionPlan,
            boolean blocked, String blockedReason, Instant blockedAt,
            Instant createdAt, Instant lastLoginAt,
            long totalGreetings, long activeGreetings, long blockedGreetings
    ) {}

    public record AdminGreetingDto(
            Long id, String publicId,
            Long ownerId, String ownerName, String ownerEmail, boolean ownerBlocked, boolean isGuest,
            String recipientName, String senderName, String occasionName, String themeName,
            String experienceType, String language, String status, String lifecycleState,
            boolean active, boolean blocked, String blockedReason, Instant blockedAt, String blockedBy,
            String message, String secretMessage, int mediaCount, List<MediaItemDto> media,
            String slug, String shareUrl, boolean passwordProtected, boolean linkRevoked,
            long openCount, long reactionCount, long rsvpCount,
            Instant scheduledAt, Instant expiresAt, Instant createdAt, Instant updatedAt
    ) {}

    public record NotificationItemDto(
            String eventId,
            String type,
            Long itemId,
            Long greetingId,
            String slug,
            String recipientName,
            String occasionName,
            String senderName,
            String emoji,
            String message,
            String attending,
            Integer guestCount,
            boolean seenBySender,
            Instant createdAt
    ) {}

    public record NotificationInboxDto(
            long unreadCount,
            List<NotificationItemDto> items
    ) {}

    public record MarkNotificationsReadRequest(
            Long greetingId,
            String eventId
    ) {}
}
