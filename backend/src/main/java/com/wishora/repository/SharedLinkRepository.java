package com.wishora.repository;

import com.wishora.entity.SharedLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface SharedLinkRepository extends JpaRepository<SharedLink, Long> {
    Optional<SharedLink> findBySlug(String slug);
    Optional<SharedLink> findTopByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    boolean existsBySlug(String slug);
    void deleteByGreetingId(Long greetingId);

    @Query("SELECT s FROM SharedLink s WHERE s.greeting.id IN :greetingIds ORDER BY s.createdAt DESC")
    List<SharedLink> findAllByGreetingIdsOrderByCreatedAtDesc(@Param("greetingIds") List<Long> greetingIds);

    @Query("SELECT s FROM SharedLink s JOIN FETCH s.greeting WHERE s.expiresAt IS NOT NULL AND s.expiresAt < :cutoff")
    List<SharedLink> findExpiredLinks(@Param("cutoff") Instant cutoff);
}
