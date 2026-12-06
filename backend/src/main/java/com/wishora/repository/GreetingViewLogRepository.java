package com.wishora.repository;

import com.wishora.entity.GreetingViewLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface GreetingViewLogRepository extends JpaRepository<GreetingViewLog, Long> {
    List<GreetingViewLog> findByGreetingIdOrderByOpenedAtDesc(Long greetingId);
    void deleteByGreetingId(Long greetingId);

    @Query("""
            SELECT v FROM GreetingViewLog v
            JOIN FETCH v.greeting g
            LEFT JOIN FETCH g.occasion
            WHERE g.user.id = :userId
            ORDER BY v.openedAt DESC
            """)
    List<GreetingViewLog> findAllForOwnerOrderByOpenedAtDesc(@Param("userId") Long userId);

    @Query("SELECT COUNT(v) FROM GreetingViewLog v WHERE v.greeting.user.id = :userId AND (v.seenBySender IS NULL OR v.seenBySender = false)")
    long countUnreadForOwner(@Param("userId") Long userId);

    @Modifying
    @Query("""
            UPDATE GreetingViewLog v
            SET v.seenBySender = true
            WHERE v.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (v.seenBySender IS NULL OR v.seenBySender = false)
            """)
    int markAllReadForOwner(@Param("userId") Long userId);

    @Modifying
    @Query("""
            UPDATE GreetingViewLog v
            SET v.seenBySender = true
            WHERE v.greeting.id = :greetingId
            AND v.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (v.seenBySender IS NULL OR v.seenBySender = false)
            """)
    int markAllReadForOwnerAndGreeting(@Param("userId") Long userId, @Param("greetingId") Long greetingId);

    @Modifying
    @Query("""
            UPDATE GreetingViewLog v
            SET v.seenBySender = true
            WHERE v.id = :id
            AND v.greeting.id IN (
                SELECT g.id FROM Greeting g WHERE g.user.id = :userId
            )
            AND (v.seenBySender IS NULL OR v.seenBySender = false)
            """)
    int markOneReadForOwner(@Param("userId") Long userId, @Param("id") Long id);
}
