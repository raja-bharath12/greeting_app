package com.wishora.repository;

import com.wishora.entity.SharedLink;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SharedLinkRepository extends JpaRepository<SharedLink, Long> {
    Optional<SharedLink> findBySlug(String slug);
    Optional<SharedLink> findTopByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    boolean existsBySlug(String slug);
    void deleteByGreetingId(Long greetingId);
}
