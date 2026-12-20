package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "message_rooms")
public class MessageRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String slug;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(length = 500)
    private String prompt;

    @Column(name = "visibility_mode", nullable = false, length = 24)
    private String visibilityMode = "PUBLIC_WALL"; // PUBLIC_WALL | PRIVATE_INBOX | TWO_WAY_THREAD

    @Column(name = "allow_anonymous", nullable = false)
    private boolean allowAnonymous = true;

    @Column(name = "passcode_hash", length = 120)
    private String passcodeHash;

    @Column(name = "is_locked", nullable = false)
    private boolean isLocked = false;

    @Column(name = "accent_color", length = 20)
    private String accentColor = "#f59e0b";

    @Column(name = "bg_style", length = 24)
    private String bgStyle = "midnight";

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "view_count", nullable = false)
    private long viewCount = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getPrompt() { return prompt; }
    public void setPrompt(String prompt) { this.prompt = prompt; }
    public String getVisibilityMode() { return visibilityMode; }
    public void setVisibilityMode(String visibilityMode) { this.visibilityMode = visibilityMode; }
    public boolean isAllowAnonymous() { return allowAnonymous; }
    public void setAllowAnonymous(boolean allowAnonymous) { this.allowAnonymous = allowAnonymous; }
    public String getPasscodeHash() { return passcodeHash; }
    public void setPasscodeHash(String passcodeHash) { this.passcodeHash = passcodeHash; }
    public boolean isLocked() { return isLocked; }
    public void setLocked(boolean locked) { isLocked = locked; }
    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }
    public String getBgStyle() { return bgStyle; }
    public void setBgStyle(String bgStyle) { this.bgStyle = bgStyle; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public long getViewCount() { return viewCount; }
    public void setViewCount(long viewCount) { this.viewCount = viewCount; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
