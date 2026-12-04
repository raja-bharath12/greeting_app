package com.wishora.repository;

import com.wishora.entity.GreetingRsvp;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GreetingRsvpRepository extends JpaRepository<GreetingRsvp, Long> {
    List<GreetingRsvp> findByGreetingIdOrderByCreatedAtDesc(Long greetingId);
    void deleteByGreetingId(Long greetingId);
}
