package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.dto.WishoraDtos.*;
import com.wishora.entity.Greeting;
import com.wishora.entity.User;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.UnauthorizedException;
import com.wishora.repository.GreetingRepository;
import com.wishora.repository.SharedLinkRepository;
import com.wishora.repository.UserRepository;
import com.wishora.security.AdminAuthorizationService;
import com.wishora.security.AuthenticatedUser;
import com.wishora.security.FirebaseTokenVerifier;
import com.wishora.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final GreetingRepository greetingRepository;
    private final SharedLinkRepository sharedLinkRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final FirebaseTokenVerifier firebaseTokenVerifier;
    private final WishoraProperties properties;
    private final AdminAuthorizationService adminAuthorizationService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UserRepository userRepository,
            GreetingRepository greetingRepository,
            SharedLinkRepository sharedLinkRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            FirebaseTokenVerifier firebaseTokenVerifier,
            WishoraProperties properties,
            AdminAuthorizationService adminAuthorizationService
    ) {
        this.userRepository = userRepository;
        this.greetingRepository = greetingRepository;
        this.sharedLinkRepository = sharedLinkRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.firebaseTokenVerifier = firebaseTokenVerifier;
        this.properties = properties;
        this.adminAuthorizationService = adminAuthorizationService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (adminAuthorizationService.isAllowedAdminEmail(normalizedEmail)) {
            throw new BadRequestException("This account must sign in using Google Sign-In.");
        }
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new BadRequestException("An account with this email already exists.");
        }
        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole("USER");
        user.setSubscriptionPlan("FREE");
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user), firebaseTokenVerifier.isFirebaseEnabled() ? "firebase+jwt" : "development-jwt");
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (adminAuthorizationService.isAllowedAdminEmail(normalizedEmail)) {
            throw new UnauthorizedException("Please use Continue with Google to sign in to this account.");
        }
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));
        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }
        if (user.isBlocked()) {
            throw new UnauthorizedException(blockedMessage(user));
        }
        if (!"USER".equals(user.getRole())) {
            user.setRole("USER");
        }
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user), firebaseTokenVerifier.isFirebaseEnabled() ? "firebase+jwt" : "development-jwt");
    }

    @Transactional
    public AuthResponse loginWithFirebase(FirebaseLoginRequest req) {
        var decoded = firebaseTokenVerifier.verify(req.idToken())
                .orElseThrow(() -> new UnauthorizedException("Firebase authentication is not enabled or token is invalid."));
        String normalizedEmail = decoded.email().trim().toLowerCase();
        String expectedRole = adminAuthorizationService.resolveRoleForVerifiedGoogleLogin(
                normalizedEmail, decoded.emailVerified());

        User user = userRepository.findByFirebaseUid(decoded.uid())
                .or(() -> userRepository.findByEmail(normalizedEmail))
                .map(existing -> {
                    if (existing.isBlocked()) {
                        throw new UnauthorizedException(blockedMessage(existing));
                    }
                    if (existing.getFirebaseUid() == null || existing.getFirebaseUid().isBlank()
                            || existing.getFirebaseUid().startsWith("google-dev-")) {
                        existing.setFirebaseUid(decoded.uid());
                    }
                    if ((existing.getAvatarUrl() == null || existing.getAvatarUrl().isBlank())
                            && decoded.picture() != null && !decoded.picture().isBlank()) {
                        existing.setAvatarUrl(decoded.picture());
                    }
                    if ((existing.getName() == null || existing.getName().isBlank())
                            && decoded.name() != null && !decoded.name().isBlank()) {
                        existing.setName(decoded.name());
                    }
                    existing.setRole(expectedRole);
                    existing.setLastLoginAt(Instant.now());
                    return userRepository.save(existing);
                })
                .orElseGet(() -> {
                    User u = new User();
                    u.setFirebaseUid(decoded.uid());
                    u.setEmail(normalizedEmail);
                    u.setName(decoded.name() != null && !decoded.name().isBlank() ? decoded.name() : normalizedEmail);
                    u.setAvatarUrl(decoded.picture());
                    u.setRole(expectedRole);
                    u.setSubscriptionPlan("FREE");
                    u.setLastLoginAt(Instant.now());
                    return userRepository.save(u);
                });
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user), "firebase");
    }

    public AuthConfigDto getAuthConfig() {
        return new AuthConfigDto(
                firebaseTokenVerifier.isFirebaseEnabled(),
                isDevelopmentEnv(),
                properties.env() != null ? properties.env() : "development"
        );
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleAuthRequest req) {
        if (req.idToken() != null && !req.idToken().isBlank() && firebaseTokenVerifier.isFirebaseEnabled()) {
            return loginWithFirebase(new FirebaseLoginRequest(req.idToken()));
        }
        String normalizedEmail = req.email().trim().toLowerCase();
        if (adminAuthorizationService.isAllowedAdminEmail(normalizedEmail)) {
            throw new UnauthorizedException("Administrator sign-in requires verified Google authentication.");
        }
        if (!isDevelopmentEnv()) {
            throw new UnauthorizedException("Google sign-in requires Firebase/OAuth configuration in production.");
        }
        String trimmedName = req.name().trim();
        String trimmedAvatar = req.avatarUrl() != null && !req.avatarUrl().isBlank() ? req.avatarUrl().trim() : null;

        User user = userRepository.findByEmail(normalizedEmail).map(existing -> {
            if (existing.isBlocked()) {
                throw new UnauthorizedException(blockedMessage(existing));
            }
            if ((existing.getAvatarUrl() == null || existing.getAvatarUrl().isBlank()) && trimmedAvatar != null) {
                existing.setAvatarUrl(trimmedAvatar);
            }
            if (existing.getName() == null || existing.getName().isBlank()) {
                existing.setName(trimmedName);
            }
            existing.setRole("USER");
            existing.setLastLoginAt(Instant.now());
            return userRepository.save(existing);
        }).orElseGet(() -> {
            User u = new User();
            u.setName(trimmedName);
            u.setEmail(normalizedEmail);
            u.setAvatarUrl(trimmedAvatar);
            u.setFirebaseUid("google-dev-" + UUID.randomUUID());
            u.setRole("USER");
            u.setSubscriptionPlan("FREE");
            u.setLastLoginAt(Instant.now());
            return userRepository.save(u);
        });

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user), "google-dev");
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        String envLabel = isDevelopmentEnv() ? "development" : "production";
        if (adminAuthorizationService.isAllowedAdminEmail(normalizedEmail)) {
            return new ForgotPasswordResponse(
                    "sent",
                    "This account uses Google Sign-In. Please click Continue with Google.",
                    envLabel,
                    null,
                    15
            );
        }
        var userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty() || userOpt.get().isBlocked()) {
            return new ForgotPasswordResponse(
                    "sent",
                    "If an account exists for " + normalizedEmail + ", a 6-digit password reset code has been prepared.",
                    envLabel,
                    null,
                    15
            );
        }

        String code = String.valueOf(100000 + secureRandom.nextInt(900000));
        User user = userOpt.get();
        user.setResetToken(passwordEncoder.encode(code));
        user.setResetTokenExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        userRepository.save(user);

        return new ForgotPasswordResponse(
                "sent",
                isDevelopmentEnv()
                        ? "Verification code generated in development mode. Enter the 6-digit code below to set a new password."
                        : "If an account exists for " + normalizedEmail + ", a 6-digit password reset code has been sent.",
                envLabel,
                isDevelopmentEnv() ? code : null,
                15
        );
    }

    @Transactional
    public AuthResponse resetPassword(ResetPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (adminAuthorizationService.isAllowedAdminEmail(normalizedEmail)) {
            throw new BadRequestException("Password reset is disabled for Google-managed administrator accounts.");
        }
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification code."));
        if (user.isBlocked()) {
            throw new UnauthorizedException(blockedMessage(user));
        }

        if (user.getResetToken() == null
                || user.getResetTokenExpiresAt() == null
                || user.getResetTokenExpiresAt().isBefore(Instant.now())
                || !passwordEncoder.matches(req.code().trim(), user.getResetToken())) {
            throw new BadRequestException("Invalid or expired verification code. Please request a new one.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiresAt(null);
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user), firebaseTokenVerifier.isFirebaseEnabled() ? "firebase+jwt" : "development-jwt");
    }

    public UserProfileDto getProfile(AuthenticatedUser principal) {
        return toDto(requireUser(principal));
    }

    @Transactional
    public UserProfileDto updateProfile(AuthenticatedUser principal, UpdateProfileRequest req) {
        User user = requireUser(principal);
        user.setName(req.name().trim());
        if (req.avatarUrl() != null) {
            String trimmedAvatar = req.avatarUrl().trim();
            user.setAvatarUrl(trimmedAvatar.isEmpty() ? null : trimmedAvatar);
        }
        return toDto(userRepository.save(user));
    }

    @Transactional
    public void changePassword(AuthenticatedUser principal, ChangePasswordRequest req) {
        User user = requireUser(principal);
        if (adminAuthorizationService.isAllowedAdminEmail(user.getEmail())) {
            throw new BadRequestException("Password login is disabled for Google-managed administrator accounts.");
        }
        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public int claimGuestLinks(AuthenticatedUser principal, List<String> slugs) {
        User user = requireUser(principal);
        if (slugs == null || slugs.isEmpty()) {
            return 0;
        }
        int claimed = 0;
        for (String slug : slugs) {
            if (slug == null || slug.isBlank()) continue;
            var linkOpt = sharedLinkRepository.findBySlug(slug.trim());
            if (linkOpt.isPresent()) {
                Greeting g = linkOpt.get().getGreeting();
                if (g.getUser() == null) {
                    g.setUser(user);
                    greetingRepository.save(g);
                    claimed++;
                }
            }
        }
        return claimed;
    }

    private boolean isDevelopmentEnv() {
        return properties.env() == null || "development".equalsIgnoreCase(properties.env());
    }

    private String blockedMessage(User user) {
        String reason = user.getBlockedReason();
        return "Your account has been suspended by an administrator."
                + (reason != null && !reason.isBlank() ? " Reason: " + reason : "");
    }

    private User requireUser(AuthenticatedUser principal) {
        if (principal == null) {
            throw new UnauthorizedException("Please sign in to continue.");
        }
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new UnauthorizedException("User account no longer exists."));
        if (user.isBlocked()) {
            throw new UnauthorizedException(blockedMessage(user));
        }
        return user;
    }

    public UserProfileDto toDto(User u) {
        return new UserProfileDto(
                u.getId(),
                u.getName(),
                u.getEmail(),
                adminAuthorizationService.resolveEffectiveRole(u),
                u.getAvatarUrl(),
                u.getSubscriptionPlan()
        );
    }
}
