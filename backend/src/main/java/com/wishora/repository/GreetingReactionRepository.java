package com.wishora.repository;

import com.wishora.entity.GreetingReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface GreetingReactionRepository extends JpaRepository<GreetingReaction, Long> {
    List<GreetingReaction> findTop30ByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    List<GreetingReaction> findByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    long countByGreetingId(Long greetingId);
    void deleteByGreetingId(Long greetingId);

    @Query("""
            SELECT r FROM GreetingReaction r
            JOIN FETCH r.greeting g
            LEFT JOIN FETCH g.occasion
            WHERE g.user.id = :userId
            ORDER BY r.createdAt DESC
            """)
    List<GreetingReaction> findAllForOwnerOrderByCreatedAtDesc(@Param("userId") Long userId);

    @Query("SELECT COUNT(r) FROM GreetingReaction r WHERE r.greeting.user.id = :userId AND (r.seenBySender IS NULL OR r.seenBySender = false)")
    long countUnreadForOwner(@Param("userId") Long userId);

    @Modifying
    @Query("""
            UPDATE GreetingReaction r
            SET r.seenBySender = true
            WHERE r.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (r.seenBySender IS NULL OR r.seenBySender = false)
            """)
    int markAllReadForOwner(@Param("userId") Long userId);

    @Modifying
    @Query("""
            UPDATE GreetingReaction r
            SET r.seenBySender = true
            WHERE r.greeting.id = :greetingId
            AND r.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (r.seenBySender IS NULL OR r.seenBySender = false)
            """)
    int markAllReadForOwnerAndGreeting(@Param("userId") Long userId, @Param("greetingId") Long greetingId);

    @Modifying
    @Query("""
            UPDATE GreetingReaction r
            SET r.seenBySender = true
            WHERE r.id = :id
            AND r.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (r.seenBySender IS NULL OR r.seenBySender = false)
            """)
    int markOneReadForOwner(@Param("userId") Long userId, @Param("id") Long id);
}
