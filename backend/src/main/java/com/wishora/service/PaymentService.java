package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.entity.Greeting;
import com.wishora.entity.Payment;
import com.wishora.entity.Subscription;
import com.wishora.entity.User;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.GreetingRepository;
import com.wishora.repository.PaymentRepository;
import com.wishora.repository.SubscriptionRepository;
import com.wishora.repository.UserRepository;
import com.wishora.security.AuthenticatedUser;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;
    private final GreetingRepository greetingRepository;
    private final WishoraProperties properties;
    private final RestTemplate restTemplate = new RestTemplate();

    public PaymentService(
            PaymentRepository paymentRepository,
            SubscriptionRepository subscriptionRepository,
            UserRepository userRepository,
            GreetingRepository greetingRepository,
            WishoraProperties properties
    ) {
        this.paymentRepository = paymentRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
        this.greetingRepository = greetingRepository;
        this.properties = properties;
    }

    @Transactional
    public CreateOrderResponse createOrder(CreateOrderRequest req, AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String plan = req.planType().toUpperCase();
        int amountInr = switch (plan) {
            case "PREMIUM" -> 199;
            case "SPECIAL" -> 499;
            default -> throw new BadRequestException("Unsupported plan type: " + plan);
        };

        String orderId;
        String mode = "development";
        String keyId = "rzp_test_wishora_dev";

        if (properties.razorpay() != null && properties.razorpay().enabled()
                && properties.razorpay().keyId() != null && !properties.razorpay().keyId().isBlank()) {
            orderId = createRazorpayRemoteOrder(amountInr, plan);
            mode = "razorpay";
            keyId = properties.razorpay().keyId();
        } else {
            orderId = "order_dev_" + UUID.randomUUID().toString().substring(0, 12);
        }

        Payment payment = new Payment();
        payment.setUser(user);
        if (req.greetingId() != null) {
            Greeting g = greetingRepository.findById(req.greetingId()).orElse(null);
            payment.setGreeting(g);
        }
        payment.setRazorpayOrderId(orderId);
        payment.setAmountInr(amountInr);
        payment.setCurrency("INR");
        payment.setPlanType(plan);
        payment.setPaymentStatus("CREATED");
        paymentRepository.save(payment);

        return new CreateOrderResponse(orderId, amountInr, "INR", plan, keyId, mode);
    }

    @Transactional
    public PaymentDto verifyPayment(VerifyPaymentRequest req, AuthenticatedUser principal) {
        Payment payment = paymentRepository.findByRazorpayOrderId(req.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + req.orderId()));

        if (!payment.getUser().getId().equals(principal.userId())) {
            throw new BadRequestException("Order does not belong to current user.");
        }

        boolean valid;
        if (properties.razorpay() != null && properties.razorpay().enabled()
                && properties.razorpay().keySecret() != null && !properties.razorpay().keySecret().isBlank()) {
            String expected = hmacSha256(req.orderId() + "|" + req.paymentId(), properties.razorpay().keySecret());
            valid = expected.equals(req.signature());
        } else {
            // Development mode verification: requires non-empty dev signature
            valid = req.orderId().startsWith("order_dev_") && req.signature() != null && !req.signature().isBlank();
        }

        if (!valid) {
            payment.setPaymentStatus("FAILED");
            paymentRepository.save(payment);
            throw new BadRequestException("Payment signature verification failed.");
        }

        payment.setRazorpayPaymentId(req.paymentId());
        payment.setRazorpaySignature(req.signature());
        payment.setPaymentStatus("PAID");
        paymentRepository.save(payment);

        User user = payment.getUser();
        user.setSubscriptionPlan(payment.getPlanType());
        userRepository.save(user);

        Subscription sub = new Subscription();
        sub.setUser(user);
        sub.setPlanId(payment.getPlanType());
        sub.setStatus("ACTIVE");
        sub.setExpiryDate(Instant.now().plus(30, ChronoUnit.DAYS));
        subscriptionRepository.save(sub);

        return toDto(payment);
    }

    public List<PaymentDto> listMyPayments(AuthenticatedUser principal) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
                .map(this::toDto)
                .toList();
    }

    @SuppressWarnings("unchecked")
    private String createRazorpayRemoteOrder(int amountInr, String plan) {
        String auth = properties.razorpay().keyId() + ":" + properties.razorpay().keySecret();
        String encoded = Base64.getEncoder().encodeToString(auth.getBytes(StandardCharsets.UTF_8));
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Basic " + encoded);

        Map<String, Object> body = Map.of(
                "amount", amountInr * 100,
                "currency", "INR",
                "receipt", "wishora_" + plan + "_" + System.currentTimeMillis()
        );
        ResponseEntity<Map> response = restTemplate.postForEntity(
                "https://api.razorpay.com/v1/orders", new HttpEntity<>(body, headers), Map.class);
        if (response.getBody() == null || !response.getBody().containsKey("id")) {
            throw new RuntimeException("Failed to create Razorpay order");
        }
        return String.valueOf(response.getBody().get("id"));
    }

    private String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception ex) {
            throw new RuntimeException("Signature verification error", ex);
        }
    }

    public PaymentDto toDto(Payment p) {
        return new PaymentDto(
                p.getId(), p.getRazorpayOrderId(), p.getRazorpayPaymentId(),
                p.getAmountInr(), p.getPlanType(), p.getPaymentStatus(), p.getCreatedAt()
        );
    }
}
