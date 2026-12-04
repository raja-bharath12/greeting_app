package com.wishora.service;

import com.wishora.dto.WishoraDtos.MusicTrackDto;
import com.wishora.entity.MusicTrack;
import com.wishora.repository.MusicTrackRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MusicService {

    private final MusicTrackRepository musicTrackRepository;

    public MusicService(MusicTrackRepository musicTrackRepository) {
        this.musicTrackRepository = musicTrackRepository;
    }

    @Cacheable("music")
    public List<MusicTrackDto> listActive() {
        return musicTrackRepository.findByIsActiveTrueOrderByIdAsc().stream()
                .map(this::toDto)
                .toList();
    }

    public MusicTrackDto toDto(MusicTrack m) {
        return new MusicTrackDto(
                m.getId(), m.getTitle(), m.getArtist(), m.getMood(), m.getOccasionTag(),
                m.getDurationSeconds(), m.getAudioUrl(), m.getLicenseType(), m.getIsPremium(), m.getIsActive()
        );
    }
}
