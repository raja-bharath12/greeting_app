package com.wishora.repository;

import com.wishora.entity.MessageRoom;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MessageRoomRepository extends JpaRepository<MessageRoom, Long> {
    Optional<MessageRoom> findBySlug(String slug);
    boolean existsBySlug(String slug);
    List<MessageRoom> findByOwnerIdOrderByUpdatedAtDesc(Long ownerId);
}
