package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "greeting_reactions", indexes = {
        @Index(name = "idx_greeting_reactions_greeting", columnList = "greeting_id")
})
public class GreetingReaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "greeting_id", nullable = false)
    private Greeting greeting;

    @Column(nullable = false, length = 16)
    private String emoji;

    @Column(name = "reactor_name", length = 100)
    private String reactorName;

    @Column(name = "reply_message", columnDefinition = "TEXT")
    private String replyMessage;

    @Column(name = "seen_by_sender")
    private Boolean seenBySender = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Greeting getGreeting() { return greeting; }
    public void setGreeting(Greeting greeting) { this.greeting = greeting; }
    public String getEmoji() { return emoji; }
    public void setEmoji(String emoji) { this.emoji = emoji; }
    public String getReactorName() { return reactorName; }
    public void setReactorName(String reactorName) { this.reactorName = reactorName; }
    public String getReplyMessage() { return replyMessage; }
    public void setReplyMessage(String replyMessage) { this.replyMessage = replyMessage; }
    public Boolean getSeenBySender() { return seenBySender; }
    public void setSeenBySender(Boolean seenBySender) { this.seenBySender = seenBySender; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
