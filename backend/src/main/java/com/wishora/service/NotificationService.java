package com.wishora.service;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.entity.Greeting;
import com.wishora.entity.GreetingReaction;
import com.wishora.entity.GreetingRsvp;
import com.wishora.entity.GreetingViewLog;
import com.wishora.entity.SharedLink;
import com.wishora.exception.UnauthorizedException;
import com.wishora.repository.GreetingReactionRepository;
import com.wishora.repository.GreetingRsvpRepository;
import com.wishora.repository.GreetingViewLogRepository;
import com.wishora.repository.SharedLinkRepository;
import com.wishora.security.AuthenticatedUser;
import jakarta.annotation.PreDestroy;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private static final int MAX_INBOX_ITEMS = 200;

    private final GreetingReactionRepository reactionRepository;
    private final GreetingRsvpRepository rsvpRepository;
    private final GreetingViewLogRepository viewLogRepository;
    private final SharedLinkRepository sharedLinkRepository;

    private final ConcurrentHashMap<Long, CopyOnWriteArrayList<SseEmitter>> emittersByUser = new ConcurrentHashMap<>();
    private final ScheduledExecutorService heartbeatScheduler = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "wishora-sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public NotificationService(
            GreetingReactionRepository reactionRepository,
            GreetingRsvpRepository rsvpRepository,
            GreetingViewLogRepository viewLogRepository,
            SharedLinkRepository sharedLinkRepository
    ) {
        this.reactionRepository = reactionRepository;
        this.rsvpRepository = rsvpRepository;
        this.viewLogRepository = viewLogRepository;
        this.sharedLinkRepository = sharedLinkRepository;
        this.heartbeatScheduler.scheduleAtFixedRate(this::sendHeartbeats, 25, 25, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void shutdown() {
        heartbeatScheduler.shutdownNow();
        emittersByUser.values().forEach(list -> list.forEach(SseEmitter::complete));
        emittersByUser.clear();
    }

    public SseEmitter subscribe(AuthenticatedUser principal) {
        if (principal == null) {
            throw new UnauthorizedException("Please sign in to receive live notifications.");
        }

        Long userId = principal.userId();
        SseEmitter emitter = new SseEmitter(0L);
        CopyOnWriteArrayList<SseEmitter> userEmitters = emittersByUser.computeIfAbsent(userId, id -> new CopyOnWriteArrayList<>());
        userEmitters.add(emitter);

        Runnable cleanup = () -> removeEmitter(userId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        try {
            long unreadCount = countUnread(userId);
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of(
                            "status", "connected",
                            "unreadCount", unreadCount,
                            "timestamp", Instant.now().toString()
                    ), MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            cleanup.run();
        }

        return emitter;
    }

    @Transactional(readOnly = true)
    public NotificationInboxDto getInbox(AuthenticatedUser principal) {
        if (principal == null) {
            throw new UnauthorizedException("Please sign in to view notifications.");
        }

        Long userId = principal.userId();
        List<GreetingReaction> reactions = reactionRepository.findAllForOwnerOrderByCreatedAtDesc(userId);
        List<GreetingRsvp> rsvps = rsvpRepository.findAllForOwnerOrderByCreatedAtDesc(userId);
        List<GreetingViewLog> viewLogs = viewLogRepository.findAllForOwnerOrderByOpenedAtDesc(userId);

        Set<Long> greetingIds = new LinkedHashSet<>();
        reactions.forEach(r -> greetingIds.add(r.getGreeting().getId()));
        rsvps.forEach(r -> greetingIds.add(r.getGreeting().getId()));
        viewLogs.forEach(v -> greetingIds.add(v.getGreeting().getId()));

        Map<Long, String> slugByGreetingId = greetingIds.isEmpty()
                ? Collections.emptyMap()
                : sharedLinkRepository.findAllByGreetingIdsOrderByCreatedAtDesc(new ArrayList<>(greetingIds)).stream()
                        .collect(Collectors.toMap(
                                link -> link.getGreeting().getId(),
                                SharedLink::getSlug,
                                (first, ignored) -> first
                        ));

        List<NotificationItemDto> allItems = new ArrayList<>(reactions.size() + rsvps.size() + viewLogs.size());
        for (GreetingReaction reaction : reactions) {
            Greeting g = reaction.getGreeting();
            allItems.add(toReactionNotification(g, slugByGreetingId.get(g.getId()), reaction));
        }
        for (GreetingRsvp rsvp : rsvps) {
            Greeting g = rsvp.getGreeting();
            allItems.add(toRsvpNotification(g, slugByGreetingId.get(g.getId()), rsvp));
        }
        for (GreetingViewLog viewLog : viewLogs) {
            Greeting g = viewLog.getGreeting();
            allItems.add(toOpenNotification(g, slugByGreetingId.get(g.getId()), viewLog));
        }

        allItems.sort(Comparator.comparing(NotificationItemDto::createdAt).reversed());
        long unreadCount = allItems.stream().filter(item -> !item.seenBySender()).count();
        List<NotificationItemDto> bounded = allItems.size() > MAX_INBOX_ITEMS
                ? allItems.subList(0, MAX_INBOX_ITEMS)
                : allItems;

        return new NotificationInboxDto(unreadCount, List.copyOf(bounded));
    }

    @Transactional
    public NotificationInboxDto markAsRead(AuthenticatedUser principal, Long greetingId, String eventId) {
        if (principal == null) {
            throw new UnauthorizedException("Please sign in to update notifications.");
        }

        Long userId = principal.userId();
        if (eventId != null && !eventId.isBlank()) {
            markSingleEventRead(userId, eventId.trim());
        } else if (greetingId != null) {
            reactionRepository.markAllReadForOwnerAndGreeting(userId, greetingId);
            rsvpRepository.markAllReadForOwnerAndGreeting(userId, greetingId);
            viewLogRepository.markAllReadForOwnerAndGreeting(userId, greetingId);
        } else {
            reactionRepository.markAllReadForOwner(userId);
            rsvpRepository.markAllReadForOwner(userId);
            viewLogRepository.markAllReadForOwner(userId);
        }
        return getInbox(principal);
    }

    private void markSingleEventRead(Long userId, String eventId) {
        int dashIdx = eventId.indexOf('-');
        if (dashIdx <= 0 || dashIdx >= eventId.length() - 1) return;
        String kind = eventId.substring(0, dashIdx).toUpperCase();
        Long itemId;
        try {
            itemId = Long.parseLong(eventId.substring(dashIdx + 1));
        } catch (NumberFormatException ex) {
            return;
        }
        switch (kind) {
            case "REACTION" -> reactionRepository.markOneReadForOwner(userId, itemId);
            case "RSVP" -> rsvpRepository.markOneReadForOwner(userId, itemId);
            case "OPEN" -> viewLogRepository.markOneReadForOwner(userId, itemId);
            default -> {}
        }
    }

    public void publishReaction(Greeting greeting, String slug, GreetingReaction reaction) {
        if (greeting.getUser() == null || greeting.getUser().getId() == null) {
            return;
        }
        Long ownerId = greeting.getUser().getId();
        NotificationItemDto payload = toReactionNotification(greeting, slug, reaction);
        dispatchAfterCommit(ownerId, payload);
    }

    public void publishRsvp(Greeting greeting, String slug, GreetingRsvp rsvp) {
        if (greeting.getUser() == null || greeting.getUser().getId() == null) {
            return;
        }
        Long ownerId = greeting.getUser().getId();
        NotificationItemDto payload = toRsvpNotification(greeting, slug, rsvp);
        dispatchAfterCommit(ownerId, payload);
    }

    public void publishOpen(Greeting greeting, String slug, GreetingViewLog viewLog) {
        if (greeting.getUser() == null || greeting.getUser().getId() == null) {
            return;
        }
        Long ownerId = greeting.getUser().getId();
        NotificationItemDto payload = toOpenNotification(greeting, slug, viewLog);
        dispatchAfterCommit(ownerId, payload);
    }

    private long countUnread(Long userId) {
        return reactionRepository.countUnreadForOwner(userId)
                + rsvpRepository.countUnreadForOwner(userId)
                + viewLogRepository.countUnreadForOwner(userId);
    }

    private NotificationItemDto toReactionNotification(Greeting g, String slug, GreetingReaction reaction) {
        String occasionName = g.resolveOccasionName("Greeting");
        return new NotificationItemDto(
                "REACTION-" + reaction.getId(),
                "REACTION",
                reaction.getId(),
                g.getId(),
                slug,
                g.getRecipientName(),
                occasionName,
                reaction.getReactorName(),
                reaction.getEmoji(),
                reaction.getReplyMessage(),
                null,
                null,
                !Boolean.FALSE.equals(reaction.getSeenBySender()),
                reaction.getCreatedAt()
        );
    }

    private NotificationItemDto toRsvpNotification(Greeting g, String slug, GreetingRsvp rsvp) {
        String occasionName = g.resolveOccasionName("Greeting");
        String emoji = switch (rsvp.getAttending()) {
            case "MAYBE" -> "🤔";
            case "NO" -> "❌";
            default -> "✅";
        };
        return new NotificationItemDto(
                "RSVP-" + rsvp.getId(),
                "RSVP",
                rsvp.getId(),
                g.getId(),
                slug,
                g.getRecipientName(),
                occasionName,
                rsvp.getGuestName(),
                emoji,
                rsvp.getNote(),
                rsvp.getAttending(),
                rsvp.getGuestCount(),
                !Boolean.FALSE.equals(rsvp.getSeenBySender()),
                rsvp.getCreatedAt()
        );
    }

    private NotificationItemDto toOpenNotification(Greeting g, String slug, GreetingViewLog viewLog) {
        String occasionName = g.resolveOccasionName("Greeting");
        return new NotificationItemDto(
                "OPEN-" + viewLog.getId(),
                "OPEN",
                viewLog.getId(),
                g.getId(),
                slug,
                g.getRecipientName(),
                occasionName,
                viewLog.getViewerName(),
                "👀",
                null,
                null,
                null,
                !Boolean.FALSE.equals(viewLog.getSeenBySender()),
                viewLog.getOpenedAt()
        );
    }

    public void publishMessageLinkResponse(Long ownerId, String slug, String roomTitle, Long entryId, String senderName, String emoji, String message) {
        if (ownerId == null) {
            return;
        }
        NotificationItemDto item = new NotificationItemDto(
                "MSG-" + entryId,
                "MESSAGE_LINK",
                entryId,
                null,
                slug,
                roomTitle,
                "Message Link",
                senderName,
                emoji != null && !emoji.isBlank() ? emoji : "💬",
                message,
                null,
                null,
                false,
                Instant.now()
        );
        dispatchAfterCommit(ownerId, item);
    }

    private void dispatchAfterCommit(Long ownerId, NotificationItemDto payload) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    pushToUser(ownerId, payload);
                }
            });
        } else {
            pushToUser(ownerId, payload);
        }
    }

    private void pushToUser(Long ownerId, NotificationItemDto payload) {
        CopyOnWriteArrayList<SseEmitter> emitters = emittersByUser.get(ownerId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .id(payload.eventId())
                        .name("notification")
                        .data(payload, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                removeEmitter(ownerId, emitter);
            }
        }
    }

    private void sendHeartbeats() {
        emittersByUser.forEach((userId, emitters) -> {
            for (SseEmitter emitter : emitters) {
                try {
                    emitter.send(SseEmitter.event().comment("keepalive"));
                } catch (Exception ex) {
                    removeEmitter(userId, emitter);
                }
            }
        });
    }

    private void removeEmitter(Long userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> emitters = emittersByUser.get(userId);
        if (emitters != null) {
            emitters.remove(emitter);
            if (emitters.isEmpty()) {
                emittersByUser.remove(userId, emitters);
            }
        }
    }
}
