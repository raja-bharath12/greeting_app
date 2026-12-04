package com.wishora.repository;

import com.wishora.entity.MusicTrack;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MusicTrackRepository extends JpaRepository<MusicTrack, Long> {
    List<MusicTrack> findByIsActiveTrueOrderByIdAsc();
    Optional<MusicTrack> findByTitleIgnoreCase(String title);
}
