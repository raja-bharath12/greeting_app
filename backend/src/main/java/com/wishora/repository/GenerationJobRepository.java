package com.wishora.repository;

import com.wishora.entity.GenerationJob;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GenerationJobRepository extends JpaRepository<GenerationJob, Long> {
    Optional<GenerationJob> findByJobUuid(String jobUuid);
    List<GenerationJob> findByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    List<GenerationJob> findTop50ByOrderByCreatedAtDesc();
    void deleteByGreetingId(Long greetingId);
}
