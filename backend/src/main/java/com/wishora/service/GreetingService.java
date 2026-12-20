package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.entity.*;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.exception.UnauthorizedException;
import com.wishora.repository.*;
import com.wishora.security.AuthenticatedUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class GreetingService {

    private static final String SLUG_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_PHOTO_COUNT = 25;
    private static final Pattern MANAGED_MEDIA_URL_PATTERN = Pattern.compile("/api/media/files/[A-Za-z0-9/_.-]+");

    private final GreetingRepository greetingRepository;
    private final GreetingMediaRepository mediaRepository;
    private final GreetingReactionRepository reactionRepository;
    private final GreetingRsvpRepository rsvpRepository;
    private final GreetingViewLogRepository viewLogRepository;
    private final OccasionRepository occasionRepository;
    private final ThemeRepository themeRepository;
    private final MusicTrackRepository musicRepository;
    private final UserRepository userRepository;
    private final SharedLinkRepository sharedLinkRepository;
    private final GeneratedVideoRepository videoRepository;
    private final GenerationJobRepository jobRepository;
    private final PaymentRepository paymentRepository;
    private final PasswordEncoder passwordEncoder;
    private final WishoraProperties properties;
    private final NotificationService notificationService;
    private final StorageService storageService;
    private final PlatformTransactionManager transactionManager;

    public GreetingService(
            GreetingRepository greetingRepository,
            GreetingMediaRepository mediaRepository,
            GreetingReactionRepository reactionRepository,
            GreetingRsvpRepository rsvpRepository,
            GreetingViewLogRepository viewLogRepository,
            OccasionRepository occasionRepository,
            ThemeRepository themeRepository,
            MusicTrackRepository musicRepository,
            UserRepository userRepository,
            SharedLinkRepository sharedLinkRepository,
            GeneratedVideoRepository videoRepository,
            GenerationJobRepository jobRepository,
            PaymentRepository paymentRepository,
            PasswordEncoder passwordEncoder,
            WishoraProperties properties,
            NotificationService notificationService,
            StorageService storageService,
            PlatformTransactionManager transactionManager
    ) {
        this.greetingRepository = greetingRepository;
        this.mediaRepository = mediaRepository;
        this.reactionRepository = reactionRepository;
        this.rsvpRepository = rsvpRepository;
        this.viewLogRepository = viewLogRepository;
        this.occasionRepository = occasionRepository;
        this.themeRepository = themeRepository;
        this.musicRepository = musicRepository;
        this.userRepository = userRepository;
        this.sharedLinkRepository = sharedLinkRepository;
        this.videoRepository = videoRepository;
        this.jobRepository = jobRepository;
        this.paymentRepository = paymentRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
        this.notificationService = notificationService;
        this.storageService = storageService;
        this.transactionManager = transactionManager;
    }

    @Transactional
    public GreetingDto create(SaveGreetingRequest req, AuthenticatedUser principal) {
        Greeting g = new Greeting();
        g.setPublicId(UUID.randomUUID().toString());
        if (principal != null) {
            userRepository.findById(principal.userId()).ifPresent(g::setUser);
        }
        applyFields(g, req);
        g.setStatus("DRAFT");
        g = greetingRepository.save(g);
        syncMedia(g, req.media());
        return toDto(g);
    }

    @Transactional
    public GreetingDto update(Long id, SaveGreetingRequest req, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + id));
        assertCanAccessOwnedGreeting(g, principal, "edit");
        if (g.isBlocked()) {
            throw new BadRequestException("This greeting has been blocked by an administrator and cannot be edited.");
        }
        if (g.getUser() == null && principal != null) {
            userRepository.findById(principal.userId()).ifPresent(g::setUser);
        }
        applyFields(g, req);
        g = greetingRepository.save(g);
        if (req.media() != null) {
            syncMedia(g, req.media());
        }
        return toDto(g);
    }

    @Transactional(readOnly = true)
    public GreetingDto getById(Long id, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + id));
        assertCanAccessOwnedGreeting(g, principal, "view");
        return toDto(g);
    }

    @Transactional(readOnly = true)
    public List<GreetingDto> listMyGreetings(AuthenticatedUser principal) {
        return greetingRepository.findByUserIdOrderByUpdatedAtDesc(principal.userId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public GreetingDto publish(Long id, PublishGreetingRequest req, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + id));
        assertCanAccessOwnedGreeting(g, principal, "publish");
        if (g.isBlocked()) {
            throw new BadRequestException("This greeting has been blocked by an administrator and cannot be published.");
        }
        g.setStatus("PUBLISHED");
        greetingRepository.save(g);

        SharedLink link = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId())
                .orElseGet(() -> {
                    SharedLink l = new SharedLink();
                    l.setGreeting(g);
                    l.setSlug(generateUniqueSlug());
                    return l;
                });

        if (req != null) {
            link.setIsPublic(req.isPublic() == null || req.isPublic());
            if (req.password() != null) {
                link.setPasswordHash(req.password().isBlank() ? null : passwordEncoder.encode(req.password()));
            }
            if (req.customSlug() != null && !req.customSlug().isBlank()) {
                String sanitized = req.customSlug().trim().toLowerCase()
                        .replaceAll("[^a-z0-9-]+", "-")
                        .replaceAll("^-+|-+$", "");
                if (sanitized.length() < 3 || sanitized.length() > 32) {
                    throw new BadRequestException("Custom link name must be 3 to 32 letters/numbers/hyphens.");
                }
                if (!sanitized.equals(link.getSlug())) {
                    if (sharedLinkRepository.existsBySlug(sanitized)) {
                        throw new BadRequestException("Link name '/g/" + sanitized + "' is already taken. Try another!");
                    }
                    link.setSlug(sanitized);
                }
            }
            link.setExpiresAt(req.expiresAt());
            Integer postOpenMins = req.expireAfterOpenMinutes() != null && req.expireAfterOpenMinutes() > 0
                    ? req.expireAfterOpenMinutes()
                    : null;
            link.setExpireAfterOpenMinutes(postOpenMins);
            if (postOpenMins != null && link.getFirstOpenedAt() != null) {
                Instant postOpenDeadline = link.getFirstOpenedAt().plusSeconds(postOpenMins * 60L);
                if (link.getExpiresAt() == null || postOpenDeadline.isBefore(link.getExpiresAt())) {
                    link.setExpiresAt(postOpenDeadline);
                }
            }
        }
        link.setRevoked(false);
        sharedLinkRepository.save(link);

        return toDto(g);
    }

    @Transactional
    public Greeting resolveAccessiblePublicGreeting(String slug, String password) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked by the sender.");
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(Instant.now())) {
            purgeGreetingNow(link.getGreeting().getId());
            throw new BadRequestException("This greeting link has expired and its data has been deleted.");
        }

        Greeting g = link.getGreeting();
        boolean passwordRequired = link.getPasswordHash() != null && !link.getPasswordHash().isBlank();
        if (passwordRequired) {
            if (password == null || !passwordEncoder.matches(password, link.getPasswordHash())) {
                throw new UnauthorizedException("Please unlock this greeting with its passcode before downloading.");
            }
        }
        if (g.getScheduledAt() != null && g.getScheduledAt().isAfter(Instant.now())) {
            throw new BadRequestException("This greeting is scheduled to unlock later and cannot be downloaded yet.");
        }
        // Touch lazy associations inside transaction
        g.getOccasion().getName();
        g.getTheme().getName();
        if (g.getMusic() != null) {
            g.getMusic().getTitle();
        }
        return g;
    }

    @Transactional(readOnly = true)
    public Greeting resolveAccessibleOwnedGreeting(Long greetingId, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        assertCanAccessOwnedGreeting(g, principal, "download");
        if (g.isBlocked()) {
            throw new BadRequestException("This greeting has been blocked by an administrator and cannot be downloaded.");
        }
        g.getOccasion().getName();
        g.getTheme().getName();
        if (g.getMusic() != null) {
            g.getMusic().getTitle();
        }
        return g;
    }

    @Transactional
    public GreetingDto updateLinkPassword(Long greetingId, LinkPasswordRequest req, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        assertCanAccessOwnedGreeting(g, principal, "update password for");
        SharedLink link = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(greetingId)
                .orElseThrow(() -> new BadRequestException("Publish this greeting first before setting a link password."));
        boolean enable = req != null && Boolean.TRUE.equals(req.enabled());
        if (enable) {
            String pwd = req.password() != null ? req.password().trim() : "";
            if (pwd.isEmpty()) {
                throw new BadRequestException("Please enter a password to enable link protection.");
            }
            link.setPasswordHash(passwordEncoder.encode(pwd));
        } else {
            link.setPasswordHash(null);
        }
        sharedLinkRepository.save(link);
        return toDto(g);
    }

    @Transactional
    public void revokeLink(Long greetingId, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        assertCanAccessOwnedGreeting(g, principal, "revoke");
        sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(greetingId).ifPresent(link -> {
            link.setRevoked(true);
            sharedLinkRepository.save(link);
        });
    }

    @Transactional
    public void delete(Long greetingId, AuthenticatedUser principal) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        assertCanAccessOwnedGreeting(g, principal, "delete");
        purgeGreetingAndAssets(g);
    }

    @Transactional
    public void adminDeleteGreeting(Long greetingId) {
        Greeting g = greetingRepository.findById(greetingId)
                .orElseThrow(() -> new ResourceNotFoundException("Greeting not found: " + greetingId));
        purgeGreetingAndAssets(g);
    }

    @Transactional
    public int purgeExpiredLinks() {
        Instant now = Instant.now();
        List<SharedLink> expiredLinks = sharedLinkRepository.findExpiredLinks(now);
        if (expiredLinks.isEmpty()) {
            return 0;
        }
        Set<Long> greetingIds = expiredLinks.stream()
                .map(l -> l.getGreeting().getId())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        int purged = 0;
        for (Long greetingId : greetingIds) {
            Optional<Greeting> greetingOpt = greetingRepository.findById(greetingId);
            if (greetingOpt.isEmpty()) {
                continue;
            }
            boolean hasActiveLink = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(greetingId)
                    .map(latest -> latest.getExpiresAt() == null || !latest.getExpiresAt().isBefore(now))
                    .orElse(false);
            if (!hasActiveLink) {
                purgeGreetingAndAssets(greetingOpt.get());
                purged++;
            }
        }
        return purged;
    }

    @Transactional(readOnly = true)
    public int purgeOrphanedUploads() {
        List<String> referenced = new ArrayList<>();
        referenced.addAll(mediaRepository.findAllReferencedMediaUrls());
        referenced.addAll(mediaRepository.findAllReferencedStorageKeys());
        referenced.addAll(greetingRepository.findAllReferencedCustomMusicUrls());
        referenced.addAll(greetingRepository.findAllReferencedCustomVoiceUrls());
        referenced.addAll(greetingRepository.findAllReferencedVoiceAudioUrls());
        greetingRepository.findAllReferencedCustomThemeConfigs()
                .forEach(cfg -> referenced.addAll(extractManagedMediaUrlsFromJson(cfg)));
        musicRepository.findAll().forEach(mt -> {
            if (mt.getAudioUrl() != null) referenced.add(mt.getAudioUrl());
        });
        return storageService.purgeOrphanedLocalUploads(referenced, java.time.Duration.ofHours(2));
    }

    public void purgeGreetingNow(Long greetingId) {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        tx.executeWithoutResult(status ->
                greetingRepository.findById(greetingId).ifPresent(this::purgeGreetingAndAssets)
        );
    }

    private void purgeGreetingAndAssets(Greeting g) {
        Long greetingId = g.getId();
        List<String> assetsToDelete = new ArrayList<>();
        mediaRepository.findByGreetingIdOrderBySortOrderAsc(greetingId).forEach(m -> {
            if (m.getStorageKey() != null) assetsToDelete.add(m.getStorageKey());
            if (m.getMediaUrl() != null) assetsToDelete.add(m.getMediaUrl());
        });
        if (g.getCustomMusicUrl() != null) assetsToDelete.add(g.getCustomMusicUrl());
        if (g.getCustomVoiceUrl() != null) assetsToDelete.add(g.getCustomVoiceUrl());
        if (g.getVoiceAudioUrl() != null) assetsToDelete.add(g.getVoiceAudioUrl());
        if (g.getCustomThemeConfigJson() != null) {
            assetsToDelete.addAll(extractManagedMediaUrlsFromJson(g.getCustomThemeConfigJson()));
        }
        videoRepository.findByGreetingIdOrderByCreatedAtDesc(greetingId).forEach(v -> {
            if (v.getVideoUrl() != null) assetsToDelete.add(v.getVideoUrl());
        });

        paymentRepository.clearGreetingReference(greetingId);
        viewLogRepository.deleteByGreetingId(greetingId);
        rsvpRepository.deleteByGreetingId(greetingId);
        reactionRepository.deleteByGreetingId(greetingId);
        mediaRepository.deleteByGreetingId(greetingId);
        sharedLinkRepository.deleteByGreetingId(greetingId);
        videoRepository.deleteByGreetingId(greetingId);
        jobRepository.deleteByGreetingId(greetingId);
        greetingRepository.delete(g);

        if (!assetsToDelete.isEmpty()) {
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        storageService.deleteAll(assetsToDelete);
                    }
                });
            } else {
                storageService.deleteAll(assetsToDelete);
            }
        }
    }

    @Transactional
    public GreetingReactionDto addReaction(String slug, CreateReactionRequest req) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked.");
        }
        GreetingReaction reaction = new GreetingReaction();
        reaction.setGreeting(link.getGreeting());
        reaction.setEmoji(req.emoji().trim().substring(0, Math.min(req.emoji().trim().length(), 16)));
        reaction.setReactorName(req.reactorName() != null && !req.reactorName().isBlank()
                ? req.reactorName().trim()
                : link.getGreeting().getRecipientName());
        reaction.setReplyMessage(req.replyMessage() != null && !req.replyMessage().isBlank()
                ? req.replyMessage().trim()
                : null);
        reaction.setSeenBySender(false);
        reaction = reactionRepository.save(reaction);
        notificationService.publishReaction(link.getGreeting(), link.getSlug(), reaction);
        return toReactionDto(reaction);
    }

    @Transactional
    public GreetingRsvpDto addRsvp(String slug, CreateRsvpRequest req) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked.");
        }
        GreetingRsvp rsvp = new GreetingRsvp();
        rsvp.setGreeting(link.getGreeting());
        rsvp.setGuestName(req.guestName().trim());
        String status = req.attending() != null ? req.attending().trim().toUpperCase() : "YES";
        if (!List.of("YES", "MAYBE", "NO").contains(status)) {
            status = "YES";
        }
        rsvp.setAttending(status);
        rsvp.setGuestCount(req.guestCount() != null && req.guestCount() > 0 ? Math.min(req.guestCount(), 25) : 1);
        rsvp.setNote(req.note() != null && !req.note().isBlank() ? req.note().trim() : null);
        rsvp.setSeenBySender(false);
        rsvp = rsvpRepository.save(rsvp);
        notificationService.publishRsvp(link.getGreeting(), link.getSlug(), rsvp);
        return toRsvpDto(rsvp);
    }

    @Transactional
    public GreetingOpenDto recordOpen(String slug, RecordGreetingOpenRequest req) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked by the sender.");
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(Instant.now())) {
            purgeGreetingNow(link.getGreeting().getId());
            throw new BadRequestException("This greeting link has expired and its data has been deleted.");
        }

        Greeting g = link.getGreeting();
        boolean passwordRequired = link.getPasswordHash() != null && !link.getPasswordHash().isBlank();
        if (passwordRequired && (req.password() == null || !passwordEncoder.matches(req.password(), link.getPasswordHash()))) {
            throw new UnauthorizedException("Please unlock this greeting with its passcode first.");
        }
        if (g.getScheduledAt() != null && g.getScheduledAt().isAfter(Instant.now())) {
            throw new BadRequestException("This greeting is scheduled to unlock later.");
        }

        String rawName = req.viewerName() != null ? req.viewerName().trim() : "";
        if (rawName.isEmpty()) {
            throw new BadRequestException("Please enter your name before opening.");
        }
        String safeName = rawName.length() > 120 ? rawName.substring(0, 120) : rawName;

        GreetingViewLog logEntry = new GreetingViewLog();
        logEntry.setGreeting(g);
        logEntry.setViewerName(safeName);
        logEntry.setSeenBySender(false);
        logEntry = viewLogRepository.save(logEntry);

        long currentCount = link.getOpenCount() != null ? link.getOpenCount() : 0L;
        link.setOpenCount(currentCount + 1);
        applyFirstOpenExpiry(link, logEntry.getOpenedAt());
        link.setLastOpenedAt(logEntry.getOpenedAt());
        sharedLinkRepository.save(link);

        notificationService.publishOpen(g, link.getSlug(), logEntry);
        return toOpenDto(logEntry);
    }

    @Transactional(readOnly = true)
    public PublicGreetingResponse peekMetadata(String slug) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked by the sender.");
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(Instant.now())) {
            purgeGreetingNow(link.getGreeting().getId());
            throw new BadRequestException("This greeting link has expired and its data has been deleted.");
        }
        Greeting g = link.getGreeting();
        return new PublicGreetingResponse(
                slug, g.getStatus(),
                link.getPasswordHash() != null && !link.getPasswordHash().isBlank(),
                false,
                g.getRecipientName(), g.getSenderName(), g.getRelationship(), g.getLanguage(),
                g.getOccasion().getSlug(), resolveEffectiveOccasionName(g), g.getTheme().getName(),
                resolveEffectiveThemeConfig(g), g.getCustomThemeConfigJson(),
                null, null, g.getSurpriseRevealType(), g.getExperienceType(),
                null, null, g.getVoiceId(), null, null, null, List.of(), g.getScheduledAt(),
                null, null, List.of(), null, null, List.of(),
                null, null, null, null, g.getVoiceNarrationEnabled(),
                link.getExpiresAt(), link.getExpireAfterOpenMinutes()
        );
    }

    @Transactional
    public PublicGreetingResponse viewPublic(String slug, String password) {
        return viewPublic(slug, password, true);
    }

    @Transactional
    public PublicGreetingResponse viewPublic(String slug, String password, boolean countOpen) {
        SharedLink link = sharedLinkRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("This greeting link does not exist."));
        if (isBlockedForPublic(link.getGreeting())) {
            throw new BadRequestException("This greeting has been blocked by an administrator for platform safety.");
        }
        if (Boolean.TRUE.equals(link.getRevoked())) {
            throw new BadRequestException("This greeting link has been revoked by the sender.");
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(Instant.now())) {
            purgeGreetingNow(link.getGreeting().getId());
            throw new BadRequestException("This greeting link has expired and its data has been deleted.");
        }

        Greeting g = link.getGreeting();
        String effectiveThemeConfig = resolveEffectiveThemeConfig(g);
        boolean passwordRequired = link.getPasswordHash() != null && !link.getPasswordHash().isBlank();
        if (passwordRequired) {
            if (password == null || !passwordEncoder.matches(password, link.getPasswordHash())) {
                return new PublicGreetingResponse(
                        slug, g.getStatus(), true, true,
                        g.getRecipientName(), g.getSenderName(), g.getRelationship(), g.getLanguage(),
                        g.getOccasion().getSlug(), resolveEffectiveOccasionName(g), g.getTheme().getName(),
                        effectiveThemeConfig, g.getCustomThemeConfigJson(),
                        null, null, g.getSurpriseRevealType(), g.getExperienceType(),
                        null, null, g.getVoiceId(), null, null, null, List.of(), g.getScheduledAt(),
                        null, null, List.of(), null, null, List.of(),
                        null, null, null, null, g.getVoiceNarrationEnabled(),
                        link.getExpiresAt(), link.getExpireAfterOpenMinutes()
                );
            }
        }

        if (g.getScheduledAt() != null && g.getScheduledAt().isAfter(Instant.now())) {
            return new PublicGreetingResponse(
                    slug, "SCHEDULED", false, true,
                    g.getRecipientName(), g.getSenderName(), g.getRelationship(), g.getLanguage(),
                    g.getOccasion().getSlug(), resolveEffectiveOccasionName(g), g.getTheme().getName(),
                    effectiveThemeConfig, g.getCustomThemeConfigJson(),
                    null, null, g.getSurpriseRevealType(), g.getExperienceType(),
                    null, null, g.getVoiceId(), null, null, null, List.of(), g.getScheduledAt(),
                    null, null, List.of(), null, null, List.of(),
                    null, null, null, null, g.getVoiceNarrationEnabled(),
                    link.getExpiresAt(), link.getExpireAfterOpenMinutes()
            );
        }

        if (countOpen) {
            long currentCount = link.getOpenCount() != null ? link.getOpenCount() : 0L;
            link.setOpenCount(currentCount + 1);
            applyFirstOpenExpiry(link, Instant.now());
            link.setLastOpenedAt(Instant.now());
            sharedLinkRepository.save(link);
        }

        List<MediaItemDto> media = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId()).stream()
                .map(this::toMediaDto)
                .toList();
        String videoUrl = videoRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId())
                .map(GeneratedVideo::getVideoUrl)
                .orElse(null);
        List<GreetingReactionDto> reactions = reactionRepository.findByGreetingIdOrderByCreatedAtDesc(g.getId()).stream()
                .map(this::toReactionDto)
                .toList();
        List<GreetingRsvpDto> rsvps = rsvpRepository.findByGreetingIdOrderByCreatedAtDesc(g.getId()).stream()
                .map(this::toRsvpDto)
                .toList();
        List<GreetingOpenDto> opens = viewLogRepository.findByGreetingIdOrderByOpenedAtDesc(g.getId()).stream()
                .map(this::toOpenDto)
                .toList();

        return new PublicGreetingResponse(
                slug,
                g.getStatus(),
                passwordRequired,
                false,
                g.getRecipientName(),
                g.getSenderName(),
                g.getRelationship(),
                g.getLanguage(),
                g.getOccasion().getSlug(),
                resolveEffectiveOccasionName(g),
                g.getTheme().getName(),
                effectiveThemeConfig,
                g.getCustomThemeConfigJson(),
                g.getMessage(),
                g.getSecretMessage(),
                g.getSurpriseRevealType(),
                g.getExperienceType(),
                resolveEffectiveMusicTitle(g),
                resolveEffectiveMusicAudioUrl(g),
                g.getVoiceId(),
                g.getVoiceAudioUrl(),
                g.getCustomVoiceUrl(),
                videoUrl,
                media,
                g.getScheduledAt(),
                g.getChaptersJson(),
                g.getStickersJson(),
                reactions,
                g.getEventConfigJson(),
                g.getGiftConfigJson(),
                rsvps,
                g.getCustomMusicUrl(),
                g.getCustomMusicTitle(),
                g.getMusicStartSec(),
                g.getMusicDurationSec(),
                g.getVoiceNarrationEnabled(),
                link.getExpiresAt(),
                link.getExpireAfterOpenMinutes()
        );
    }

    public String resolveEffectiveMusicTitle(Greeting g) {
        if (g.getCustomMusicUrl() != null && !g.getCustomMusicUrl().isBlank()) {
            return (g.getCustomMusicTitle() != null && !g.getCustomMusicTitle().isBlank())
                    ? g.getCustomMusicTitle()
                    : "Custom Soundtrack";
        }
        return g.getMusic() != null ? g.getMusic().getTitle() : null;
    }

    public String resolveEffectiveMusicAudioUrl(Greeting g) {
        if (g.getCustomMusicUrl() != null && !g.getCustomMusicUrl().isBlank()) {
            return g.getCustomMusicUrl();
        }
        return g.getMusic() != null ? g.getMusic().getAudioUrl() : null;
    }

    public String resolveEffectiveOccasionName(Greeting g) {
        return g.resolveOccasionName("Celebration");
    }

    public String resolveEffectiveThemeConfig(Greeting g) {
        if (g.getCustomThemeConfigJson() != null && !g.getCustomThemeConfigJson().isBlank()) {
            return g.getCustomThemeConfigJson();
        }
        return g.getTheme().getConfigJson();
    }

    private void applyFields(Greeting g, SaveGreetingRequest req) {
        Occasion occasion = occasionRepository.findById(req.occasionId())
                .orElseThrow(() -> new ResourceNotFoundException("Occasion not found: " + req.occasionId()));
        Theme theme = themeRepository.findById(req.themeId())
                .orElseThrow(() -> new ResourceNotFoundException("Theme not found: " + req.themeId()));
        MusicTrack music = req.musicId() != null ? musicRepository.findById(req.musicId()).orElse(null) : null;

        g.setOccasion(occasion);
        String trimmedCustomOccasion = req.customOccasionName() != null ? req.customOccasionName().trim() : "";
        g.setCustomOccasionName(!trimmedCustomOccasion.isEmpty() && !trimmedCustomOccasion.equalsIgnoreCase(occasion.getName())
                ? trimmedCustomOccasion
                : null);
        g.setTheme(theme);
        g.setMusic(music);
        g.setRecipientName(req.recipientName().trim());
        g.setSenderName(req.senderName().trim());
        g.setRelationship(req.relationship());
        g.setTone(req.tone());
        g.setLanguage(req.language() != null && !req.language().isBlank() ? req.language() : "English");
        g.setEmotion(req.emotion());
        g.setMessage(req.message());
        g.setSecretMessage(req.secretMessage());
        g.setSurpriseRevealType(req.surpriseRevealType() != null ? req.surpriseRevealType() : "GIFT_BOX");
        g.setExperienceType(req.experienceType() != null ? req.experienceType() : "INTERACTIVE");
        g.setVoiceNarrationEnabled(Boolean.TRUE.equals(req.voiceNarrationEnabled()));
        g.setVoiceId(req.voiceId());
        g.setVoiceAudioUrl(req.voiceAudioUrl());
        g.setCustomVoiceUrl(req.customVoiceUrl());
        g.setVideoResolution(req.videoResolution() != null ? req.videoResolution() : "1080p");
        g.setVideoAspectRatio(req.videoAspectRatio() != null ? req.videoAspectRatio() : "16:9");
        g.setDurationSeconds(req.durationSeconds() != null ? req.durationSeconds() : 30);
        g.setScheduledAt(req.scheduledAt());
        g.setCustomThemeConfigJson(req.customThemeConfigJson());
        g.setChaptersJson(req.chaptersJson());
        g.setStickersJson(req.stickersJson());
        g.setEventConfigJson(req.eventConfigJson());
        g.setGiftConfigJson(req.giftConfigJson());
        g.setCustomMusicUrl(req.customMusicUrl() != null && !req.customMusicUrl().isBlank() ? req.customMusicUrl().trim() : null);
        g.setCustomMusicTitle(req.customMusicTitle() != null && !req.customMusicTitle().isBlank() ? req.customMusicTitle().trim() : null);
        g.setMusicStartSec(req.musicStartSec() != null && req.musicStartSec() >= 0 ? req.musicStartSec() : 0.0);
        g.setMusicDurationSec(req.musicDurationSec() != null && req.musicDurationSec() >= 0 ? req.musicDurationSec() : 0.0);
    }

    private void syncMedia(Greeting g, List<MediaItemInput> inputs) {
        if (inputs == null) return;
        long photoCount = inputs.stream()
                .filter(item -> item.mediaType() == null || !"AUDIO".equalsIgnoreCase(item.mediaType()))
                .count();
        if (photoCount > MAX_PHOTO_COUNT) {
            throw new BadRequestException("You can attach up to " + MAX_PHOTO_COUNT + " photos or videos per greeting.");
        }
        mediaRepository.deleteByGreetingId(g.getId());
        int idx = 0;
        for (MediaItemInput item : inputs) {
            GreetingMedia media = new GreetingMedia();
            media.setGreeting(g);
            media.setMediaType(item.mediaType() != null ? item.mediaType() : "PHOTO");
            media.setMediaUrl(item.mediaUrl());
            media.setStorageKey(item.storageKey());
            media.setCaption(item.caption());
            media.setSortOrder(item.sortOrder() != null ? item.sortOrder() : idx++);
            media.setFileSizeBytes(item.fileSizeBytes());
            media.setMimeType(item.mimeType());
            media.setFilterPreset(item.filterPreset());
            media.setFrameStyle(item.frameStyle());
            media.setStickerTag(item.stickerTag());
            mediaRepository.save(media);
        }
    }

    private void assertCanAccessOwnedGreeting(Greeting g, AuthenticatedUser principal, String action) {
        if (g.getUser() == null) {
            return;
        }
        if (principal == null || (!g.getUser().getId().equals(principal.userId()) && !"ADMIN".equals(principal.role()))) {
            throw new UnauthorizedException("You cannot " + action + " someone else's greeting.");
        }
    }

    private void applyFirstOpenExpiry(SharedLink link, Instant openedAt) {
        if (link.getFirstOpenedAt() == null) {
            link.setFirstOpenedAt(openedAt);
            Integer mins = link.getExpireAfterOpenMinutes();
            if (mins != null && mins > 0) {
                Instant postOpenDeadline = openedAt.plusSeconds(mins * 60L);
                if (link.getExpiresAt() == null || postOpenDeadline.isBefore(link.getExpiresAt())) {
                    link.setExpiresAt(postOpenDeadline);
                }
            }
        }
    }

    private String generateUniqueSlug() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder(8);
            for (int i = 0; i < 8; i++) {
                sb.append(SLUG_CHARS.charAt(RANDOM.nextInt(SLUG_CHARS.length())));
            }
            String candidate = sb.toString();
            if (!sharedLinkRepository.existsBySlug(candidate)) {
                return candidate;
            }
        }
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private List<String> extractManagedMediaUrlsFromJson(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        List<String> urls = new ArrayList<>();
        Matcher matcher = MANAGED_MEDIA_URL_PATTERN.matcher(json);
        while (matcher.find()) {
            urls.add(matcher.group());
        }
        return urls;
    }

    private boolean isBlockedForPublic(Greeting g) {
        return g != null && (g.isBlocked() || (g.getUser() != null && g.getUser().isBlocked()));
    }

    public MediaItemDto toMediaDto(GreetingMedia m) {
        return new MediaItemDto(
                m.getId(), m.getMediaType(), m.getMediaUrl(), m.getCaption(), m.getSortOrder(),
                m.getFileSizeBytes(), m.getMimeType(), m.getFilterPreset(), m.getFrameStyle(), m.getStickerTag()
        );
    }

    private GreetingReactionDto toReactionDto(GreetingReaction r) {
        return new GreetingReactionDto(r.getId(), r.getEmoji(), r.getReactorName(), r.getReplyMessage(), r.getCreatedAt());
    }

    private GreetingRsvpDto toRsvpDto(GreetingRsvp r) {
        return new GreetingRsvpDto(r.getId(), r.getGuestName(), r.getAttending(), r.getGuestCount(), r.getNote(), r.getCreatedAt());
    }

    private GreetingOpenDto toOpenDto(GreetingViewLog v) {
        return new GreetingOpenDto(v.getId(), v.getViewerName(), v.getOpenedAt());
    }

    public GreetingDto toDto(Greeting g) {
        List<MediaItemDto> media = mediaRepository.findByGreetingIdOrderBySortOrderAsc(g.getId()).stream()
                .map(this::toMediaDto)
                .toList();
        SharedLinkDto linkDto = sharedLinkRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId())
                .map(l -> {
                    String base = properties.publicBaseUrl() != null ? properties.publicBaseUrl() : "http://localhost:5173";
                    return new SharedLinkDto(
                            l.getSlug(),
                            base + "/g/" + l.getSlug(),
                            l.getIsPublic(),
                            l.getPasswordHash() != null && !l.getPasswordHash().isBlank(),
                            l.getExpiresAt(),
                            l.getRevoked(),
                            l.getOpenCount(),
                            l.getFirstOpenedAt(),
                            l.getLastOpenedAt(),
                            l.getExpireAfterOpenMinutes()
                    );
                })
                .orElse(null);
        String videoUrl = videoRepository.findTopByGreetingIdOrderByCreatedAtDesc(g.getId())
                .map(GeneratedVideo::getVideoUrl)
                .orElse(null);
        List<GreetingReactionDto> reactions = reactionRepository.findByGreetingIdOrderByCreatedAtDesc(g.getId()).stream()
                .map(this::toReactionDto)
                .toList();
        List<GreetingRsvpDto> rsvps = rsvpRepository.findByGreetingIdOrderByCreatedAtDesc(g.getId()).stream()
                .map(this::toRsvpDto)
                .toList();
        List<GreetingOpenDto> opens = viewLogRepository.findByGreetingIdOrderByOpenedAtDesc(g.getId()).stream()
                .map(this::toOpenDto)
                .toList();

        return new GreetingDto(
                g.getId(),
                g.getPublicId(),
                g.getOccasion().getId(),
                g.getOccasion().getSlug(),
                resolveEffectiveOccasionName(g),
                g.getTheme().getId(),
                g.getTheme().getName(),
                resolveEffectiveThemeConfig(g),
                g.getCustomThemeConfigJson(),
                g.getMusic() != null ? g.getMusic().getId() : null,
                resolveEffectiveMusicTitle(g),
                resolveEffectiveMusicAudioUrl(g),
                g.getRecipientName(),
                g.getSenderName(),
                g.getRelationship(),
                g.getTone(),
                g.getLanguage(),
                g.getEmotion(),
                g.getMessage(),
                g.getSecretMessage(),
                g.getSurpriseRevealType(),
                g.getExperienceType(),
                g.getVoiceNarrationEnabled(),
                g.getVoiceId(),
                g.getVoiceAudioUrl(),
                g.getCustomVoiceUrl(),
                g.getVideoResolution(),
                g.getVideoAspectRatio(),
                g.getDurationSeconds(),
                g.getStatus(),
                g.getScheduledAt(),
                g.getCreatedAt(),
                g.getUpdatedAt(),
                media,
                linkDto,
                videoUrl,
                g.getChaptersJson(),
                g.getStickersJson(),
                reactions,
                g.getEventConfigJson(),
                g.getGiftConfigJson(),
                rsvps,
                g.getCustomMusicUrl(),
                g.getCustomMusicTitle(),
                g.getMusicStartSec(),
                g.getMusicDurationSec(),
                g.isBlocked(),
                g.getBlockedReason(),
                g.getBlockedAt(),
                opens
        );
    }
}
