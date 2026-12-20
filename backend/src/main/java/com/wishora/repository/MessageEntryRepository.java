package com.wishora.repository;

import com.wishora.entity.MessageEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageEntryRepository extends JpaRepository<MessageEntry, Long> {
    List<MessageEntry> findByRoomIdOrderByPinnedDescCreatedAtDesc(Long roomId);
    List<MessageEntry> findByRoomIdAndHiddenFalseOrderByPinnedDescCreatedAtDesc(Long roomId);
    long countByRoomId(Long roomId);
    long countByRoomIdAndSeenByOwnerFalse(Long roomId);
    void deleteByRoomId(Long roomId);
}
