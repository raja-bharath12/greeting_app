package com.wishora.repository;

import com.wishora.entity.Theme;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ThemeRepository extends JpaRepository<Theme, Long> {
    List<Theme> findByIsActiveTrue();
    List<Theme> findByOccasionIdAndIsActiveTrue(Long occasionId);
    List<Theme> findByEmotionTagIgnoreCaseAndIsActiveTrue(String emotionTag);
    Optional<Theme> findBySlug(String slug);
    long countByOccasionIdAndIsActiveTrue(Long occasionId);
}
