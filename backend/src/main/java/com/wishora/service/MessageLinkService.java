package com.wishora.service;

import com.wishora.entity.MessageEntry;
import com.wishora.entity.MessageRoom;
import com.wishora.entity.User;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.exception.UnauthorizedException;
import com.wishora.repository.MessageEntryRepository;
import com.wishora.repository.MessageRoomRepository;
import com.wishora.repository.UserRepository;
import com.wishora.security.AuthenticatedUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class MessageLinkService {

    private static final String SLUG_ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";
    private static final Set<String> VALID_MODES = Set.of("PUBLIC_WALL", "PRIVATE_INBOX", "TWO_WAY_THREAD");
    private static final Set<String> VALID_BG_STYLES = Set.of("midnight", "aurora", "warm", "ivory");
    private static final int MAX_MESSAGE_LENGTH = 1500;
    private static final int MAX_REPLY_LENGTH = 1000;

    private final MessageRoomRepository roomRepo;
    private final MessageEntryRepository entryRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final SecureRandom random = new SecureRandom();

    public MessageLinkService(
            MessageRoomRepository roomRepo,
            MessageEntryRepository entryRepo,
            UserRepository userRepo,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService
    ) {
        this.roomRepo = roomRepo;
        this.entryRepo = entryRepo;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
    }

    public record CreateRoomRequest(
            String title,
            String prompt,
            String visibilityMode,
            Boolean allowAnonymous,
            String passcode,
            String customSlug,
            String accentColor,
            String bgStyle,
            Instant expiresAt
    ) {}

    public record UpdateRoomRequest(
            String title,
            String prompt,
            String visibilityMode,
            Boolean allowAnonymous,
            String passcode,
            Boolean clearPasscode,
            Boolean locked,
            String accentColor,
            String bgStyle,
            Instant expiresAt
    ) {}

    public record SubmitEntryRequest(
            String senderName,
            Boolean anonymous,
            String emoji,
            String message
    ) {}

    public record ReplyRequest(String reply) {}
    public record ModerateEntryRequest(Boolean pinned, Boolean hidden) {}

    public record EntryDto(
            Long id,
            String senderName,
            boolean anonymous,
            String emoji,
            String message,
            String creatorReply,
            Instant creatorRepliedAt,
            boolean pinned,
            boolean hidden,
            boolean seenByOwner,
            Instant createdAt
    ) {}

    public record RoomSummaryDto(
            Long id,
            String slug,
            String title,
            String prompt,
            String visibilityMode,
            boolean allowAnonymous,
            boolean hasPasscode,
            boolean locked,
            String accentColor,
            String bgStyle,
            Instant expiresAt,
            boolean expired,
            long viewCount,
            long responseCount,
            long unreadCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record RoomDetailDto(RoomSummaryDto room, List<EntryDto> entries) {}

    public record PublicRoomDto(
            String slug,
            String ownerName,
            String title,
            String prompt,
            String visibilityMode,
            boolean allowAnonymous,
            boolean passwordRequired,
            boolean locked,
            boolean expired,
            String accentColor,
            String bgStyle,
            Instant expiresAt,
            long responseCount,
            List<EntryDto> entries
    ) {}

    @Transactional
    public RoomSummaryDto createRoom(CreateRoomRequest req, AuthenticatedUser principal) {
        if (principal == null) throw new UnauthorizedException("Please sign in first.");
        String title = req.title() != null ? req.title().trim() : "";
        if (title.isEmpty()) throw new BadRequestException("Title is required.");
        if (title.length() > 140) title = title.substring(0, 140);

        User owner = userRepo.findById(principal.userId())
                .orElseThrow(() -> new UnauthorizedException("Account not found."));

        MessageRoom room = new MessageRoom();
        room.setOwner(owner);
        room.setSlug(resolveSlug(req.customSlug()));
        room.setTitle(title);
        room.setPrompt(trimOrNull(req.prompt(), 500));
        room.setVisibilityMode(normalizeMode(req.visibilityMode()));
        room.setAllowAnonymous(req.allowAnonymous() == null || req.allowAnonymous());
        room.setAccentColor(safeHex(req.accentColor(), "#f59e0b"));
        room.setBgStyle(req.bgStyle() != null && VALID_BG_STYLES.contains(req.bgStyle()) ? req.bgStyle() : "midnight");
        room.setExpiresAt(req.expiresAt());
        if (req.passcode() != null && !req.passcode().isBlank()) {
            room.setPasscodeHash(passwordEncoder.encode(req.passcode().trim()));
        }
        room = roomRepo.save(room);
        return toSummary(room);
    }

    @Transactional(readOnly = true)
    public List<RoomSummaryDto> listMyRooms(AuthenticatedUser principal) {
        if (principal == null) throw new UnauthorizedException("Please sign in first.");
        return roomRepo.findByOwnerIdOrderByUpdatedAtDesc(principal.userId())
                .stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public RoomDetailDto getMyRoomDetail(Long roomId, AuthenticatedUser principal) {
        MessageRoom room = requireOwnedRoom(roomId, principal);
        List<MessageEntry> entries = entryRepo.findByRoomIdOrderByPinnedDescCreatedAtDesc(room.getId());
        boolean changed = false;
        for (MessageEntry e : entries) {
            if (!e.isSeenByOwner()) {
                e.setSeenByOwner(true);
                changed = true;
            }
        }
        if (changed) entryRepo.saveAll(entries);
        return new RoomDetailDto(toSummary(room), entries.stream().map(this::toEntryDto).toList());
    }

    @Transactional
    public RoomSummaryDto updateRoom(Long roomId, UpdateRoomRequest req, AuthenticatedUser principal) {
        MessageRoom room = requireOwnedRoom(roomId, principal);
        if (req.title() != null && !req.title().isBlank()) {
            String t = req.title().trim();
            room.setTitle(t.length() > 140 ? t.substring(0, 140) : t);
        }
        if (req.prompt() != null) room.setPrompt(trimOrNull(req.prompt(), 500));
        if (req.visibilityMode() != null) room.setVisibilityMode(normalizeMode(req.visibilityMode()));
        if (req.allowAnonymous() != null) room.setAllowAnonymous(req.allowAnonymous());
        if (req.locked() != null) room.setLocked(req.locked());
        if (req.accentColor() != null) room.setAccentColor(safeHex(req.accentColor(), room.getAccentColor()));
        if (req.bgStyle() != null && VALID_BG_STYLES.contains(req.bgStyle())) room.setBgStyle(req.bgStyle());
        if (req.expiresAt() != null) room.setExpiresAt(req.expiresAt());
        if (Boolean.TRUE.equals(req.clearPasscode())) {
            room.setPasscodeHash(null);
        } else if (req.passcode() != null && !req.passcode().isBlank()) {
            room.setPasscodeHash(passwordEncoder.encode(req.passcode().trim()));
        }
        room = roomRepo.save(room);
        return toSummary(room);
    }

    @Transactional
    public void deleteRoom(Long roomId, AuthenticatedUser principal) {
        MessageRoom room = requireOwnedRoom(roomId, principal);
        entryRepo.deleteByRoomId(room.getId());
        roomRepo.delete(room);
    }

    @Transactional
    public EntryDto replyToEntry(Long entryId, ReplyRequest req, AuthenticatedUser principal) {
        MessageEntry entry = entryRepo.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found."));
        requireOwnedRoom(entry.getRoom().getId(), principal);
        String reply = req.reply() != null ? req.reply().trim() : "";
        if (reply.length() > MAX_REPLY_LENGTH) reply = reply.substring(0, MAX_REPLY_LENGTH);
        entry.setCreatorReply(reply.isEmpty() ? null : reply);
        entry.setCreatorRepliedAt(reply.isEmpty() ? null : Instant.now());
        entry.setSeenByOwner(true);
        return toEntryDto(entryRepo.save(entry));
    }

    @Transactional
    public EntryDto moderateEntry(Long entryId, ModerateEntryRequest req, AuthenticatedUser principal) {
        MessageEntry entry = entryRepo.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found."));
        requireOwnedRoom(entry.getRoom().getId(), principal);
        if (req.pinned() != null) entry.setPinned(req.pinned());
        if (req.hidden() != null) entry.setHidden(req.hidden());
        entry.setSeenByOwner(true);
        return toEntryDto(entryRepo.save(entry));
    }

    @Transactional
    public void deleteEntry(Long entryId, AuthenticatedUser principal) {
        MessageEntry entry = entryRepo.findById(entryId)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found."));
        requireOwnedRoom(entry.getRoom().getId(), principal);
        entryRepo.delete(entry);
    }

    @Transactional
    public PublicRoomDto getPublicRoom(String slug, String passcode) {
        MessageRoom room = roomRepo.findBySlug(slug.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("This message link does not exist."));
        boolean expired = isExpired(room);
        boolean passwordProtected = room.getPasscodeHash() != null && !room.getPasscodeHash().isBlank();
        if (passwordProtected) {
            if (passcode == null || passcode.isBlank() || !passwordEncoder.matches(passcode.trim(), room.getPasscodeHash())) {
                return new PublicRoomDto(
                        room.getSlug(),
                        room.getOwner().getName(),
                        room.getTitle(),
                        room.getPrompt(),
                        room.getVisibilityMode(),
                        room.isAllowAnonymous(),
                        true,
                        room.isLocked(),
                        expired,
                        room.getAccentColor(),
                        room.getBgStyle(),
                        room.getExpiresAt(),
                        entryRepo.countByRoomId(room.getId()),
                        List.of()
                );
            }
        }

        room.setViewCount(room.getViewCount() + 1);
        roomRepo.save(room);

        // Strictly never leak private inbox messages publicly
        List<EntryDto> visibleEntries = "PRIVATE_INBOX".equals(room.getVisibilityMode())
                ? List.of()
                : entryRepo.findByRoomIdAndHiddenFalseOrderByPinnedDescCreatedAtDesc(room.getId())
                        .stream()
                        .map(this::toPublicEntryDto)
                        .toList();

        return new PublicRoomDto(
                room.getSlug(),
                room.getOwner().getName(),
                room.getTitle(),
                room.getPrompt(),
                room.getVisibilityMode(),
                room.isAllowAnonymous(),
                false,
                room.isLocked(),
                expired,
                room.getAccentColor(),
                room.getBgStyle(),
                room.getExpiresAt(),
                entryRepo.countByRoomId(room.getId()),
                visibleEntries
        );
    }

    @Transactional
    public EntryDto submitPublicResponse(String slug, String passcode, SubmitEntryRequest req) {
        MessageRoom room = roomRepo.findBySlug(slug.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("This message link does not exist."));
        if (isExpired(room)) {
            throw new BadRequestException("This message link has expired.");
        }
        if (room.isLocked()) {
            throw new BadRequestException("This message link is currently paused by the creator.");
        }
        if (room.getPasscodeHash() != null && !room.getPasscodeHash().isBlank()) {
            if (passcode == null || passcode.isBlank() || !passwordEncoder.matches(passcode.trim(), room.getPasscodeHash())) {
                throw new UnauthorizedException("A valid passcode is required to respond.");
            }
        }

        String msg = req.message() != null ? req.message().trim() : "";
        if (msg.isEmpty()) throw new BadRequestException("Please write a message before sending.");
        if (msg.length() > MAX_MESSAGE_LENGTH) msg = msg.substring(0, MAX_MESSAGE_LENGTH);

        boolean anon = Boolean.TRUE.equals(req.anonymous());
        if (anon && !room.isAllowAnonymous()) {
            throw new BadRequestException("Anonymous replies are disabled for this link. Please enter your name.");
        }
        String senderName = anon
                ? "Anonymous"
                : (req.senderName() != null && !req.senderName().isBlank() ? req.senderName().trim() : "");
        if (senderName.isEmpty()) {
            throw new BadRequestException("Please enter your name.");
        }
        if (senderName.length() > 100) senderName = senderName.substring(0, 100);

        String emoji = req.emoji() != null && !req.emoji().isBlank() ? req.emoji().trim() : "💬";
        if (emoji.length() > 16) emoji = emoji.substring(0, 16);

        MessageEntry entry = new MessageEntry();
        entry.setRoom(room);
        entry.setSenderName(senderName);
        entry.setAnonymous(anon);
        entry.setEmoji(emoji);
        entry.setMessage(msg);
        entry.setSeenByOwner(false);
        entry = entryRepo.save(entry);

        roomRepo.save(room); // refresh updatedAt
        notificationService.publishMessageLinkResponse(
                room.getOwner().getId(),
                room.getSlug(),
                room.getTitle(),
                entry.getId(),
                entry.getSenderName(),
                entry.getEmoji(),
                entry.getMessage()
        );
        return toPublicEntryDto(entry);
    }

    private MessageRoom requireOwnedRoom(Long roomId, AuthenticatedUser principal) {
        if (principal == null) throw new UnauthorizedException("Please sign in first.");
        MessageRoom room = roomRepo.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Message link not found."));
        if (!room.getOwner().getId().equals(principal.userId()) && !"ADMIN".equalsIgnoreCase(principal.role())) {
            throw new UnauthorizedException("You do not have permission to access this message link.");
        }
        return room;
    }

    private String resolveSlug(String customSlug) {
        if (customSlug != null && !customSlug.isBlank()) {
            String clean = customSlug.trim().toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9-]+", "-")
                    .replaceAll("^-+|-+$", "");
            if (clean.length() < 3) throw new BadRequestException("Custom link name must be at least 3 characters.");
            if (clean.length() > 50) clean = clean.substring(0, 50);
            if (roomRepo.existsBySlug(clean)) {
                throw new BadRequestException("That link name is already taken. Try another one.");
            }
            return clean;
        }
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder(8);
            for (int i = 0; i < 8; i++) sb.append(SLUG_ALPHABET.charAt(random.nextInt(SLUG_ALPHABET.length())));
            String slug = sb.toString();
            if (!roomRepo.existsBySlug(slug)) return slug;
        }
        throw new IllegalStateException("Could not generate a unique message link slug.");
    }

    private String normalizeMode(String raw) {
        if (raw == null || raw.isBlank()) return "PUBLIC_WALL";
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        return VALID_MODES.contains(upper) ? upper : "PUBLIC_WALL";
    }

    private String safeHex(String raw, String fallback) {
        if (raw != null && raw.trim().matches("^#[0-9a-fA-F]{6}$")) return raw.trim();
        return fallback;
    }

    private String trimOrNull(String raw, int max) {
        if (raw == null) return null;
        String t = raw.trim();
        if (t.isEmpty()) return null;
        return t.length() > max ? t.substring(0, max) : t;
    }

    private boolean isExpired(MessageRoom room) {
        return room.getExpiresAt() != null && Instant.now().isAfter(room.getExpiresAt());
    }

    private RoomSummaryDto toSummary(MessageRoom r) {
        return new RoomSummaryDto(
                r.getId(),
                r.getSlug(),
                r.getTitle(),
                r.getPrompt(),
                r.getVisibilityMode(),
                r.isAllowAnonymous(),
                r.getPasscodeHash() != null && !r.getPasscodeHash().isBlank(),
                r.isLocked(),
                r.getAccentColor(),
                r.getBgStyle(),
                r.getExpiresAt(),
                isExpired(r),
                r.getViewCount(),
                entryRepo.countByRoomId(r.getId()),
                entryRepo.countByRoomIdAndSeenByOwnerFalse(r.getId()),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    private EntryDto toEntryDto(MessageEntry e) {
        return new EntryDto(
                e.getId(),
                e.getSenderName(),
                e.isAnonymous(),
                e.getEmoji(),
                e.getMessage(),
                e.getCreatorReply(),
                e.getCreatorRepliedAt(),
                e.isPinned(),
                e.isHidden(),
                e.isSeenByOwner(),
                e.getCreatedAt()
        );
    }

    private EntryDto toPublicEntryDto(MessageEntry e) {
        return new EntryDto(
                e.getId(),
                e.getSenderName(),
                e.isAnonymous(),
                e.getEmoji(),
                e.getMessage(),
                e.getCreatorReply(),
                e.getCreatorRepliedAt(),
                e.isPinned(),
                false,
                true,
                e.getCreatedAt()
        );
    }
}
