package com.wishora.repository;

import com.wishora.entity.GreetingMedia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface GreetingMediaRepository extends JpaRepository<GreetingMedia, Long> {
    List<GreetingMedia> findByGreetingIdOrderBySortOrderAsc(Long greetingId);
    void deleteByGreetingId(Long greetingId);

    @Query("SELECT m.mediaUrl FROM GreetingMedia m WHERE m.mediaUrl IS NOT NULL")
    List<String> findAllReferencedMediaUrls();

    @Query("SELECT m.storageKey FROM GreetingMedia m WHERE m.storageKey IS NOT NULL")
    List<String> findAllReferencedStorageKeys();
}
