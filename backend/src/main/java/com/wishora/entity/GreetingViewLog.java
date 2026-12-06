package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "greeting_view_logs", indexes = {
        @Index(name = "idx_greeting_view_logs_greeting", columnList = "greeting_id")
})
public class GreetingViewLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "greeting_id", nullable = false)
    private Greeting greeting;

    @Column(name = "viewer_name", nullable = false, length = 120)
    private String viewerName;

    @Column(name = "seen_by_sender")
    private Boolean seenBySender = false;

    @Column(name = "opened_at", nullable = false, updatable = false)
    private Instant openedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Greeting getGreeting() { return greeting; }
    public void setGreeting(Greeting greeting) { this.greeting = greeting; }
    public String getViewerName() { return viewerName; }
    public void setViewerName(String viewerName) { this.viewerName = viewerName; }
    public Boolean getSeenBySender() { return seenBySender; }
    public void setSeenBySender(Boolean seenBySender) { this.seenBySender = seenBySender; }
    public Instant getOpenedAt() { return openedAt; }
    public void setOpenedAt(Instant openedAt) { this.openedAt = openedAt; }
}
