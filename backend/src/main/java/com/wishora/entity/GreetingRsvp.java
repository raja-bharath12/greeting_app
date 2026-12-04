package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "greeting_rsvps", indexes = {
        @Index(name = "idx_greeting_rsvps_greeting", columnList = "greeting_id")
})
public class GreetingRsvp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "greeting_id", nullable = false)
    private Greeting greeting;

    @Column(name = "guest_name", nullable = false, length = 120)
    private String guestName;

    @Column(nullable = false, length = 24)
    private String attending = "YES";

    @Column(name = "guest_count", nullable = false)
    private Integer guestCount = 1;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "seen_by_sender")
    private Boolean seenBySender = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Greeting getGreeting() { return greeting; }
    public void setGreeting(Greeting greeting) { this.greeting = greeting; }
    public String getGuestName() { return guestName; }
    public void setGuestName(String guestName) { this.guestName = guestName; }
    public String getAttending() { return attending; }
    public void setAttending(String attending) { this.attending = attending; }
    public Integer getGuestCount() { return guestCount; }
    public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Boolean getSeenBySender() { return seenBySender; }
    public void setSeenBySender(Boolean seenBySender) { this.seenBySender = seenBySender; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
