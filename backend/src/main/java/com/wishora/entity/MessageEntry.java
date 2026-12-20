package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "message_entries")
public class MessageEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private MessageRoom room;

    @Column(name = "sender_name", nullable = false, length = 100)
    private String senderName;

    @Column(name = "is_anonymous", nullable = false)
    private boolean isAnonymous = false;

    @Column(length = 16)
    private String emoji = "💬";

    @Column(nullable = false, length = 1500)
    private String message;

    @Column(name = "creator_reply", length = 1000)
    private String creatorReply;

    @Column(name = "creator_replied_at")
    private Instant creatorRepliedAt;

    @Column(nullable = false)
    private boolean pinned = false;

    @Column(nullable = false)
    private boolean hidden = false;

    @Column(name = "seen_by_owner", nullable = false)
    private boolean seenByOwner = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public MessageRoom getRoom() { return room; }
    public void setRoom(MessageRoom room) { this.room = room; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public boolean isAnonymous() { return isAnonymous; }
    public void setAnonymous(boolean anonymous) { isAnonymous = anonymous; }
    public String getEmoji() { return emoji; }
    public void setEmoji(String emoji) { this.emoji = emoji; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getCreatorReply() { return creatorReply; }
    public void setCreatorReply(String creatorReply) { this.creatorReply = creatorReply; }
    public Instant getCreatorRepliedAt() { return creatorRepliedAt; }
    public void setCreatorRepliedAt(Instant creatorRepliedAt) { this.creatorRepliedAt = creatorRepliedAt; }
    public boolean isPinned() { return pinned; }
    public void setPinned(boolean pinned) { this.pinned = pinned; }
    public boolean isHidden() { return hidden; }
    public void setHidden(boolean hidden) { this.hidden = hidden; }
    public boolean isSeenByOwner() { return seenByOwner; }
    public void setSeenByOwner(boolean seenByOwner) { this.seenByOwner = seenByOwner; }
    public Instant getCreatedAt() { return createdAt; }
}
