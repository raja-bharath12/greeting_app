package com.wishora.repository;

import com.wishora.entity.Greeting;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GreetingRepository extends JpaRepository<Greeting, Long> {
    List<Greeting> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<Greeting> findByPublicId(String publicId);
}
