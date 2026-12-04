package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.exception.BadRequestException;
import com.wishora.security.AuthenticatedUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @PostMapping("/create-order")
    public CreateOrderResponse createOrder(@RequestBody(required = false) CreateOrderRequest request,
                                           @AuthenticationPrincipal AuthenticatedUser principal) {
        throw new BadRequestException("WISHORA is completely free — payments are disabled.");
    }

    @PostMapping("/verify")
    public PaymentDto verify(@RequestBody(required = false) VerifyPaymentRequest request,
                             @AuthenticationPrincipal AuthenticatedUser principal) {
        throw new BadRequestException("WISHORA is completely free — payments are disabled.");
    }

    @GetMapping("/my")
    public List<PaymentDto> myPayments(@AuthenticationPrincipal AuthenticatedUser principal) {
        return List.of();
    }
}
