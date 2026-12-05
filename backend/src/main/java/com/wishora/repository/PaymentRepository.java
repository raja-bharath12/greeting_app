package com.wishora.repository;

import com.wishora.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);
    List<Payment> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Payment> findTop50ByOrderByCreatedAtDesc();

    @Modifying
    @Query("UPDATE Payment p SET p.greeting = null WHERE p.greeting.id = :greetingId")
    void clearGreetingReference(@Param("greetingId") Long greetingId);
}
