package com.wishora.repository;

import com.wishora.entity.GreetingReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GreetingReactionRepository extends JpaRepository<GreetingReaction, Long> {
    List<GreetingReaction> findTop30ByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    long countByGreetingId(Long greetingId);
    void deleteByGreetingId(Long greetingId);
}
