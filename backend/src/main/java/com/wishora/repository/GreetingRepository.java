package com.wishora.repository;

import com.wishora.entity.Greeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface GreetingRepository extends JpaRepository<Greeting, Long> {
    List<Greeting> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<Greeting> findByPublicId(String publicId);

    @Query("""
            SELECT g FROM Greeting g
            LEFT JOIN FETCH g.user
            JOIN FETCH g.occasion
            JOIN FETCH g.theme
            LEFT JOIN FETCH g.music
            ORDER BY g.updatedAt DESC
            """)
    List<Greeting> findAllWithDetailsOrderByUpdatedAtDesc();

    @Query("SELECT g.customMusicUrl FROM Greeting g WHERE g.customMusicUrl IS NOT NULL")
    List<String> findAllReferencedCustomMusicUrls();

    @Query("SELECT g.customVoiceUrl FROM Greeting g WHERE g.customVoiceUrl IS NOT NULL")
    List<String> findAllReferencedCustomVoiceUrls();

    @Query("SELECT g.voiceAudioUrl FROM Greeting g WHERE g.voiceAudioUrl IS NOT NULL")
    List<String> findAllReferencedVoiceAudioUrls();

    @Query("SELECT g.customThemeConfigJson FROM Greeting g WHERE g.customThemeConfigJson IS NOT NULL")
    List<String> findAllReferencedCustomThemeConfigs();
}
