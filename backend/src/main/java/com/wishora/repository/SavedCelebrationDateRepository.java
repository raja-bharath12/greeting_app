package com.wishora.repository;

import com.wishora.entity.SavedCelebrationDate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavedCelebrationDateRepository extends JpaRepository<SavedCelebrationDate, Long> {
    List<SavedCelebrationDate> findByUserIdOrderByCelebrationDateAsc(Long userId);
}
