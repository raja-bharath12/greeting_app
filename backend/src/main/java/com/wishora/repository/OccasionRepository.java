package com.wishora.repository;

import com.wishora.entity.Occasion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OccasionRepository extends JpaRepository<Occasion, Long> {
    List<Occasion> findByIsActiveTrueOrderByDisplayOrderAsc();
    Optional<Occasion> findBySlug(String slug);
}
