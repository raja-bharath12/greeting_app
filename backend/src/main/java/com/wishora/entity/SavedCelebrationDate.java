package com.wishora.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "saved_celebration_dates", indexes = {
        @Index(name = "idx_saved_dates_user", columnList = "user_id")
})
public class SavedCelebrationDate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "person_name", nullable = false, length = 120)
    private String personName;

    @Column(length = 80)
    private String relationship;

    @Column(name = "occasion_name", nullable = false, length = 80)
    private String occasionName;

    @Column(name = "celebration_date", nullable = false)
    private LocalDate celebrationDate;

    @Column(name = "remind_days_before", nullable = false)
    private Integer remindDaysBefore = 3;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getPersonName() { return personName; }
    public void setPersonName(String personName) { this.personName = personName; }
    public String getRelationship() { return relationship; }
    public void setRelationship(String relationship) { this.relationship = relationship; }
    public String getOccasionName() { return occasionName; }
    public void setOccasionName(String occasionName) { this.occasionName = occasionName; }
    public LocalDate getCelebrationDate() { return celebrationDate; }
    public void setCelebrationDate(LocalDate celebrationDate) { this.celebrationDate = celebrationDate; }
    public Integer getRemindDaysBefore() { return remindDaysBefore; }
    public void setRemindDaysBefore(Integer remindDaysBefore) { this.remindDaysBefore = remindDaysBefore; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
