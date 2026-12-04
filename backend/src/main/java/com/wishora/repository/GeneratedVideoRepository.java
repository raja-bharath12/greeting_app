package com.wishora.repository;

import com.wishora.entity.GeneratedVideo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GeneratedVideoRepository extends JpaRepository<GeneratedVideo, Long> {
    Optional<GeneratedVideo> findTopByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    List<GeneratedVideo> findByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    void deleteByGreetingId(Long greetingId);
}
