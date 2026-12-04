package com.wishora.repository;

import com.wishora.entity.GreetingMedia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GreetingMediaRepository extends JpaRepository<GreetingMedia, Long> {
    List<GreetingMedia> findByGreetingIdOrderBySortOrderAsc(Long greetingId);
    void deleteByGreetingId(Long greetingId);
}
