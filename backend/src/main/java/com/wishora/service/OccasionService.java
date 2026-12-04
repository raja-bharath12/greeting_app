package com.wishora.service;

import com.wishora.dto.WishoraDtos.CreateOccasionRequest;
import com.wishora.dto.WishoraDtos.OccasionDto;
import com.wishora.entity.Occasion;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.OccasionRepository;
import com.wishora.repository.ThemeRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class OccasionService {

    private final OccasionRepository occasionRepository;
    private final ThemeRepository themeRepository;

    public OccasionService(OccasionRepository occasionRepository, ThemeRepository themeRepository) {
        this.occasionRepository = occasionRepository;
        this.themeRepository = themeRepository;
    }

    @Cacheable("occasions")
    public List<OccasionDto> listActive() {
        return occasionRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toDto)
                .toList();
    }

    public List<OccasionDto> listAll() {
        return occasionRepository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional
    @CacheEvict(value = "occasions", allEntries = true)
    public OccasionDto create(CreateOccasionRequest req) {
        if (occasionRepository.findBySlug(req.slug()).isPresent()) {
            throw new BadRequestException("Occasion slug already exists: " + req.slug());
        }
        Occasion o = new Occasion();
        o.setSlug(req.slug().trim().toLowerCase());
        o.setName(req.name().trim());
        o.setDescription(req.description());
        o.setCategory(req.category());
        o.setPreviewImageUrl(req.previewImageUrl());
        o.setIconName(req.iconName() != null ? req.iconName() : "Sparkles");
        o.setDisplayOrder(req.displayOrder() != null ? req.displayOrder() : 100);
        o.setIsActive(true);
        return toDto(occasionRepository.save(o));
    }

    @Transactional
    @CacheEvict(value = "occasions", allEntries = true)
    public void delete(Long id) {
        if (!occasionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Occasion not found: " + id);
        }
        occasionRepository.deleteById(id);
    }

    private OccasionDto toDto(Occasion o) {
        long count = themeRepository.countByOccasionIdAndIsActiveTrue(o.getId());
        return new OccasionDto(
                o.getId(), o.getSlug(), o.getName(), o.getDescription(), o.getCategory(),
                o.getPreviewImageUrl(), o.getIconName(), o.getDisplayOrder(), o.getIsActive(), count
        );
    }
}
