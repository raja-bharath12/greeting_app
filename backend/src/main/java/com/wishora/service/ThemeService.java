package com.wishora.service;

import com.wishora.dto.WishoraDtos.CreateThemeRequest;
import com.wishora.dto.WishoraDtos.ThemeDto;
import com.wishora.entity.MusicTrack;
import com.wishora.entity.Occasion;
import com.wishora.entity.Theme;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.MusicTrackRepository;
import com.wishora.repository.OccasionRepository;
import com.wishora.repository.ThemeRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ThemeService {

    private final ThemeRepository themeRepository;
    private final OccasionRepository occasionRepository;
    private final MusicTrackRepository musicTrackRepository;

    public ThemeService(ThemeRepository themeRepository, OccasionRepository occasionRepository, MusicTrackRepository musicTrackRepository) {
        this.themeRepository = themeRepository;
        this.occasionRepository = occasionRepository;
        this.musicTrackRepository = musicTrackRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "themes", key = "{#occasionId, #emotion, #experienceType}")
    public List<ThemeDto> listThemes(Long occasionId, String emotion, String experienceType) {
        List<Theme> themes = occasionId != null
                ? themeRepository.findByOccasionIdAndIsActiveTrue(occasionId)
                : themeRepository.findByIsActiveTrue();

        return themes.stream()
                .filter(t -> emotion == null || emotion.isBlank() || emotion.equalsIgnoreCase(t.getEmotionTag()))
                .filter(t -> experienceType == null || experienceType.isBlank() || experienceType.equalsIgnoreCase(t.getExperienceType()))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ThemeDto getById(Long id) {
        Theme t = themeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Theme not found: " + id));
        return toDto(t);
    }

    @Transactional
    @CacheEvict(value = "themes", allEntries = true)
    public ThemeDto create(CreateThemeRequest req) {
        if (themeRepository.findBySlug(req.slug()).isPresent()) {
            throw new BadRequestException("Theme slug already exists: " + req.slug());
        }
        Occasion occasion = occasionRepository.findById(req.occasionId())
                .orElseThrow(() -> new ResourceNotFoundException("Occasion not found: " + req.occasionId()));

        Theme t = new Theme();
        t.setOccasion(occasion);
        t.setSlug(req.slug().trim().toLowerCase());
        t.setName(req.name().trim());
        t.setDescription(req.description());
        t.setEmotionTag(req.emotionTag() != null ? req.emotionTag() : "special");
        t.setExperienceType(req.experienceType() != null ? req.experienceType() : "INTERACTIVE");
        t.setPreviewImageUrl(req.previewImageUrl());
        t.setIsPremium(false);
        t.setPriceInr(0);
        t.setConfigJson(req.configJson());
        if (req.recommendedMusicId() != null) {
            MusicTrack music = musicTrackRepository.findById(req.recommendedMusicId()).orElse(null);
            t.setRecommendedMusic(music);
        }
        return toDto(themeRepository.save(t));
    }

    @Transactional
    @CacheEvict(value = "themes", allEntries = true)
    public void delete(Long id) {
        if (!themeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Theme not found: " + id);
        }
        themeRepository.deleteById(id);
    }

    public ThemeDto toDto(Theme t) {
        return new ThemeDto(
                t.getId(),
                t.getOccasion().getId(),
                t.getOccasion().getSlug(),
                t.getOccasion().getName(),
                t.getSlug(),
                t.getName(),
                t.getDescription(),
                t.getEmotionTag(),
                t.getExperienceType(),
                t.getPreviewImageUrl(),
                false,
                0,
                t.getRecommendedMusic() != null ? t.getRecommendedMusic().getId() : null,
                t.getConfigJson(),
                t.getIsActive()
        );
    }
}
