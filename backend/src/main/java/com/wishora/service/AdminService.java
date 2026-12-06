package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.entity.Greeting;
import com.wishora.entity.SharedLink;
import com.wishora.entity.User;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.repository.*;
import com.wishora.security.AdminAuthorizationService;
import com.wishora.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final GreetingRepository greetingRepository;
    private final GreetingMediaRepository mediaRepository;
    private final GreetingReactionRepository reactionRepository;
    private final GreetingRsvpRepository rsvpRepository;
    private final SharedLinkRepository sharedLinkRepository;
    private final ThemeRepository themeRepository;
    private final OccasionRepository occasionRepository;
    private final GenerationJobRepository jobRepository;
    private final PaymentRepository paymentRepository;
    private final WishoraProperties properties;
    private final VideoJobService videoJobService;
    private final PaymentService paymentService;
    private final GreetingService greetingService;
    private final AdminAuthorizationService adminAuthorizationService;

    public AdminService(
            UserRepository userRepository,
            GreetingRepository greetingRepository,
            GreetingMediaRepository mediaRepository,
            GreetingReactionRepository reactionRepository,
            GreetingRsvpRepository rsvpRepository,
            SharedLinkRepository sharedLinkRepository,
            ThemeRepository themeRepository,
            OccasionRepository occasionRepository,
            GenerationJobRepository jobRepository,
            PaymentRepository paymentRepository,
            WishoraProperties properties,
            VideoJobService videoJobService,
            PaymentService paymentService,
            GreetingService greetingService,
            AdminAuthorizationService adminAuthorizationService
    ) {
        this.userRepository = userRepository;
        this.greetingRepository = greetingRepository;
        this.mediaRepository = mediaRepository;
        this.reactionRepository = reactionRepository;
        this.rsvpRepository = rsvpRepository;
        this.sharedLinkRepository = sharedLinkRepository;
        this.themeRepository = themeRepository;
        this.occasionRepository = occasionRepository;
        this.jobRepository = jobRepository;
        this.paymentRepository = paymentRepository;
        this.properties = properties;
        this.videoJobService = videoJobService;
        this.paymentService = paymentService;
        this.greetingService = greetingService;
        this.adminAuthorizationService = adminAuthorizationService;
    }

    @Transactional(readOnly = true)
    public AdminOverviewDto getOverview() {
        Map<String, Object> modes = new LinkedHashMap<>();
        modes.put("gemini", properties.ai() != null && properties.ai().geminiApiKey() != null && !properties.ai().geminiApiKey().isBlank() ? "production" : "development");
        modes.put("elevenlabs", properties.ai() != null && properties.ai().elevenlabsApiKey() != null && !properties.ai().elevenlabsApiKey().isBlank() ? "production" : "development");
        modes.put("s3", properties.storage() != null && properties.storage().s3Enabled() ? "aws-s3" : "local-dev");
        modes.put("redis", properties.redis() != null && properties.redis().enabled() ? "redis" : "in-memory-async");
        modes.put("billing", "free-all-access");
        modes.put("firebase", properties.firebase() != null && properties.firebase().enabled() ? "firebase" : "development-jwt");

        List<User> allUsers = userRepository.findAll();
        long blockedUsers = allUsers.stream().filter(User::isBlocked).count();

        List<Greeting> allGreetings = greetingRepository.findAllWithDetailsOrderByUpdatedAtDesc();
        Map<Long, SharedLink> latestLinkByGreetingId = loadLatestLinksMap(allGreetings);
        Instant now = Instant.now();

        long activeGreetings = 0;
        long blockedGreetings = 0;
        long totalOpens = 0;
        for (Greeting g : allGreetings) {
            SharedLink link = latestLinkByGreetingId.get(g.getId());
            if (link != null && link.getOpenCount() != null) {
                totalOpens += link.getOpenCount();
            }
            if (g.isBlocked()) {
                blockedGreetings++;
            }
            if (isGreetingActive(g, link, now)) {
                activeGreetings++;
            }
        }

        return new AdminOverviewDto(
                allUsers.size(),
                allGreetings.size(),
                themeRepository.count(),
                occasionRepository.count(),
                jobRepository.count(),
                paymentRepository.count(),
                modes,
                activeGreetings,
                blockedGreetings,
                blockedUsers,
                totalOpens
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

    @Transactional(readOnly = true)
    public List<AdminUserDto> listUsers(String query) {
        List<User> allUsers = userRepository.findAll();
        List<Greeting> allGreetings = greetingRepository.findAllWithDetailsOrderByUpdatedAtDesc();
        Map<Long, SharedLink> latestLinks = loadLatestLinksMap(allGreetings);
        Instant now = Instant.now();

        Map<Long, long[]> countsByUserId = new HashMap<>();
        for (Greeting g : allGreetings) {
            if (g.getUser() == null) continue;
            long[] counts = countsByUserId.computeIfAbsent(g.getUser().getId(), id -> new long[3]);
            counts[0]++;
            if (isGreetingActive(g, latestLinks.get(g.getId()), now)) {
                counts[1]++;
            }
            if (g.isBlocked()) {
                counts[2]++;
            }
        }

        String normalizedQ = query != null ? query.trim().toLowerCase(Locale.ROOT) : "";

        return allUsers.stream()
                .sorted(Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .filter(u -> normalizedQ.isEmpty()
                        || containsIgnoreCase(u.getName(), normalizedQ)
                        || containsIgnoreCase(u.getEmail(), normalizedQ))
                .map(u -> {
                    long[] counts = countsByUserId.getOrDefault(u.getId(), new long[3]);
                    return new AdminUserDto(
                            u.getId(),
                            u.getName(),
                            u.getEmail(),
                            adminAuthorizationService.resolveEffectiveRole(u),
                            u.getAvatarUrl(),
                            u.getSubscriptionPlan(),
                            u.isBlocked(),
                            u.getBlockedReason(),
                            u.getBlockedAt(),
                            u.getCreatedAt(),
                            u.getLastLoginAt(),
                            counts[0],
                            counts[1],
                            counts[2]
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminGreetingDto> listGreetings(String statusFilter, Long userId, boolean guestOnly, String query) {
        List<Greeting> allGreetings = greetingRepository.findAllWithDetailsOrderByUpdatedAtDesc();
        Map<Long, SharedLink> latestLinks = loadLatestLinksMap(allGreetings);
        Instant now = Instant.now();
        String normalizedFilter = statusFilter != null ? statusFilter.trim().toUpperCase(Locale.ROOT) : "ALL";
        String normalizedQ = query != null ? query.trim().toLowerCase(Locale.ROOT) : "";

        return allGreetings.stream()
                .map(g -> toAdminGreetingDto(g, latestLinks.get(g.getId()), now))
                .filter(dto -> {
                    if (userId != null && !Objects.equals(dto.ownerId(), userId)) {
                        return false;
                    }
                    if (guestOnly && !dto.isGuest()) {
                        return false;
                    }
                    if ("ACTIVE".equals(normalizedFilter) && !dto.active()) {
                        return false;
                    }
                    if ("BLOCKED".equals(normalizedFilter) && !dto.blocked() && !dto.ownerBlocked()) {
                        return false;
                    }
                    if ("DRAFT".equals(normalizedFilter) && !"DRAFT".equals(dto.lifecycleState())) {
                        return false;
                    }
                    if ("INACTIVE".equals(normalizedFilter) && dto.active()) {
                        return false;
                    }
                    if (!normalizedQ.isEmpty()) {
                        return containsIgnoreCase(dto.recipientName(), normalizedQ)
                                || containsIgnoreCase(dto.senderName(), normalizedQ)
                                || containsIgnoreCase(dto.ownerName(), normalizedQ)
                                || containsIgnoreCase(dto.ownerEmail(), normalizedQ)
                                || containsIgnoreCase(dto.occasionName(), normalizedQ)
                                || containsIgnoreCase(dto.slug(), normalizedQ)
                                || containsIgnoreCase(dto.message(), normalizedQ);
                    }
                    return true;
                })
                .toList();
    }

    @Transactional
    public AdminGreetingDto blockGreeting(Long greetingId, String reason, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        String cleanedReason = reason != null && !reason.isBlank()
                ? reason.trim()
                : "Blocked by administrator for platform safety.";
        g.setBlocked(true);
        g.setBlockedReason(cleanedReason);
        g.setBlockedAt(Instant.now());
        g.setBlockedBy(principal != null ? principal.email() : "admin");
        g = greetingRepository.save(g);
        SharedLink link = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId()).orElse(null);
        return toAdminGreetingDto(g, link, Instant.now());
    }

    @Transactional
    public AdminGreetingDto unblockGreeting(Long greetingId) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        g.setBlocked(false);
        g.setBlockedReason(null);
        g.setBlockedAt(null);
        g.setBlockedBy(null);
        g = greetingRepository.save(g);
        SharedLink link = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId()).orElse(null);
        return toAdminGreetingDto(g, link, Instant.now());
    }

    @Transactional
    public void deleteGreeting(Long greetingId) {
        greetingService.adminDeleteGreeting(greetingId);
    }

    @Transactional
    public AdminUserDto blockUser(Long userId, String reason, AuthenticatedUser principal) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (adminAuthorizationService.isAllowedAdminEmail(user.getEmail())
                || (principal != null && Objects.equals(principal.userId(), user.getId()))) {
            throw new BadRequestException("The administrator account cannot be blocked.");
        }
        String cleanedReason = reason != null && !reason.isBlank()
                ? reason.trim()
                : "Account suspended by administrator for safety compliance.";
        user.setBlocked(true);
        user.setBlockedReason(cleanedReason);
        user.setBlockedAt(Instant.now());
        user = userRepository.save(user);
        return buildSingleUserDto(user);
    }

    @Transactional
    public AdminUserDto unblockUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setBlocked(false);
        user.setBlockedReason(null);
        user.setBlockedAt(null);
        user = userRepository.save(user);
        return buildSingleUserDto(user);
    }

    private AdminUserDto buildSingleUserDto(User u) {
        List<Greeting> userGreetings = greetingRepository.findByUserIdOrderByUpdatedAtDesc(u.getId());
        Map<Long, SharedLink> links = loadLatestLinksMap(userGreetings);
        Instant now = Instant.now();
        long activeCount = userGreetings.stream()
                .filter(g -> isGreetingActive(g, links.get(g.getId()), now))
                .count();
        long blockedCount = userGreetings.stream().filter(Greeting::isBlocked).count();

        return new AdminUserDto(
                u.getId(),
                u.getName(),
                u.getEmail(),
                adminAuthorizationService.resolveEffectiveRole(u),
                u.getAvatarUrl(),
                u.getSubscriptionPlan(),
                u.isBlocked(),
                u.getBlockedReason(),
                u.getBlockedAt(),
                u.getCreatedAt(),
                u.getLastLoginAt(),
                userGreetings.size(),
                activeCount,
                blockedCount
        );
    }

    private Map<Long, SharedLink> loadLatestLinksMap(List<Greeting> greetings) {
        if (greetings.isEmpty()) {
            return Collections.emptyMap();
        }
        List<Long> ids = greetings.stream().map(Greeting::getId).toList();
        Map<Long, SharedLink> map = new HashMap<>();
        for (SharedLink link : sharedLinkRepository.findAllByGreetingIdsOrderByCreatedAtDesc(ids)) {
            map.putIfAbsent(link.getGreeting().getId(), link);
        }
        return map;
    }

    private boolean isGreetingActive(Greeting g, SharedLink link, Instant now) {
        String state = resolveLifecycleState(g, link, now);
        return "ACTIVE".equals(state) || "SCHEDULED".equals(state);
    }

    private String resolveLifecycleState(Greeting g, SharedLink link, Instant now) {
        if (g.isBlocked()) {
            return "BLOCKED";
        }
        if (g.getUser() != null && g.getUser().isBlocked()) {
            return "OWNER_BLOCKED";
        }
        if (link != null && Boolean.TRUE.equals(link.getRevoked())) {
            return "REVOKED";
        }
        if (link != null && link.getExpiresAt() != null && link.getExpiresAt().isBefore(now)) {
            return "EXPIRED";
        }
        if ("PUBLISHED".equalsIgnoreCase(g.getStatus())) {
            if (g.getScheduledAt() != null && g.getScheduledAt().isAfter(now)) {
                return "SCHEDULED";
            }
            return "ACTIVE";
        }
        return "DRAFT";
    }

    private AdminGreetingDto toAdminGreetingDto(Greeting g, SharedLink link, Instant now) {
        String state = resolveLifecycleState(g, link, now);
        boolean active = "ACTIVE".equals(state) || "SCHEDULED".equals(state);
        User owner = g.getUser();
        boolean isGuest = owner == null;

        List<MediaItemDto> media = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId()).stream()
                .map(greetingService::toMediaDto)
                .toList();
        long reactionCount = reactionRepository.countByGreetingId(g.getId());
        long rsvpCount = rsvpRepository.findByGreetingIdOrderByCreatedAtDesc(g.getId()).size();

        String baseUrl = properties.publicBaseUrl() != null ? properties.publicBaseUrl().replaceAll("/+$", "") : "http://localhost:5173";
        String slug = link != null ? link.getSlug() : null;
        String shareUrl = slug != null ? baseUrl + "/g/" + slug : null;

        return new AdminGreetingDto(
                g.getId(),
                g.getPublicId(),
                owner != null ? owner.getId() : null,
                owner != null ? owner.getName() : "Guest Creator",
                owner != null ? owner.getEmail() : null,
                owner != null && owner.isBlocked(),
                isGuest,
                g.getRecipientName(),
                g.getSenderName(),
                g.resolveOccasionName("Celebration"),
                g.getTheme().getName(),
                g.getExperienceType(),
                g.getLanguage(),
                g.getStatus(),
                state,
                active,
                g.isBlocked(),
                g.getBlockedReason(),
                g.getBlockedAt(),
                g.getBlockedBy(),
                g.getMessage(),
                g.getSecretMessage(),
                media.size(),
                media,
                slug,
                shareUrl,
                link != null && link.getPasswordHash() != null && !link.getPasswordHash().isBlank(),
                link != null && Boolean.TRUE.equals(link.getRevoked()),
                link != null && link.getOpenCount() != null ? link.getOpenCount() : 0L,
                reactionCount,
                rsvpCount,
                g.getScheduledAt(),
                link != null ? link.getExpiresAt() : null,
                g.getCreatedAt(),
                g.getUpdatedAt()
        );
    }

    private boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
    }
}
