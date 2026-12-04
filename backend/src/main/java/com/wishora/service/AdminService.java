package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final GreetingRepository greetingRepository;
    private final ThemeRepository themeRepository;
    private final OccasionRepository occasionRepository;
    private final GenerationJobRepository jobRepository;
    private final PaymentRepository paymentRepository;
    private final WishoraProperties properties;
    private final VideoJobService videoJobService;
    private final PaymentService paymentService;
    private final AuthService authService;

    public AdminService(
            UserRepository userRepository,
            GreetingRepository greetingRepository,
            ThemeRepository themeRepository,
            OccasionRepository occasionRepository,
            GenerationJobRepository jobRepository,
            PaymentRepository paymentRepository,
            WishoraProperties properties,
            VideoJobService videoJobService,
            PaymentService paymentService,
            AuthService authService
    ) {
        this.userRepository = userRepository;
        this.greetingRepository = greetingRepository;
        this.themeRepository = themeRepository;
        this.occasionRepository = occasionRepository;
        this.jobRepository = jobRepository;
        this.paymentRepository = paymentRepository;
        this.properties = properties;
        this.videoJobService = videoJobService;
        this.paymentService = paymentService;
        this.authService = authService;
    }

    public AdminOverviewDto getOverview() {
        Map<String, Object> modes = new LinkedHashMap<>();
        modes.put("gemini", properties.ai() != null && properties.ai().geminiApiKey() != null && !properties.ai().geminiApiKey().isBlank() ? "production" : "development");
        modes.put("elevenlabs", properties.ai() != null && properties.ai().elevenlabsApiKey() != null && !properties.ai().elevenlabsApiKey().isBlank() ? "production" : "development");
        modes.put("s3", properties.storage() != null && properties.storage().s3Enabled() ? "aws-s3" : "local-dev");
        modes.put("redis", properties.redis() != null && properties.redis().enabled() ? "redis" : "in-memory-async");
        modes.put("billing", "free-all-access");
        modes.put("firebase", properties.firebase() != null && properties.firebase().enabled() ? "firebase" : "development-jwt");

        return new AdminOverviewDto(
                userRepository.count(),
                greetingRepository.count(),
                themeRepository.count(),
                occasionRepository.count(),
                jobRepository.count(),
                paymentRepository.count(),
                modes
        );
    }

    @Transactional(readOnly = true)
    public List<GenerationJobDto> listRecentJobs() {
        return jobRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(videoJobService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDto> listRecentPayments() {
        return paymentRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(paymentService::toDto)
                .toList();
    }

    public List<UserProfileDto> listUsers() {
        return userRepository.findAll().stream()
                .map(authService::toDto)
                .toList();
    }
}
