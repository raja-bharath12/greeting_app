package com.wishora.security;

import com.wishora.config.WishoraProperties;
import com.wishora.entity.User;
import com.wishora.exception.UnauthorizedException;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AdminAuthorizationService {

    private static final String DEFAULT_ADMIN_EMAIL = "bharathraja171@gmail.com";

    private final Set<String> allowedAdminEmails;

    public AdminAuthorizationService(WishoraProperties properties) {
        String configured = properties != null && properties.admin() != null
                ? properties.admin().allowedEmail()
                : null;
        if (configured == null || configured.isBlank()) {
            this.allowedAdminEmails = Set.of(DEFAULT_ADMIN_EMAIL);
        } else {
            Set<String> parsed = Arrays.stream(configured.split(","))
                    .map(String::trim)
                    .map(s -> s.toLowerCase(Locale.ROOT))
                    .filter(s -> !s.isBlank())
                    .collect(Collectors.toUnmodifiableSet());
            this.allowedAdminEmails = parsed.isEmpty() ? Set.of(DEFAULT_ADMIN_EMAIL) : parsed;
        }
    }

    public boolean isAllowedAdminEmail(String email) {
        if (email == null || email.isBlank()) {
            return false;
        }
        return allowedAdminEmails.contains(email.trim().toLowerCase(Locale.ROOT));
    }

    public boolean isEligibleAdmin(User user) {
        return user != null
                && !user.isBlocked()
                && "ADMIN".equalsIgnoreCase(user.getRole())
                && isAllowedAdminEmail(user.getEmail());
    }

    public String resolveEffectiveRole(User user) {
        return isEligibleAdmin(user) ? "ADMIN" : "USER";
    }

    public String resolveRoleForVerifiedGoogleLogin(String email, boolean emailVerified) {
        return emailVerified && isAllowedAdminEmail(email) ? "ADMIN" : "USER";
    }

    public boolean isAdminPrincipal(AuthenticatedUser principal) {
        return principal != null
                && "ADMIN".equalsIgnoreCase(principal.role())
                && isAllowedAdminEmail(principal.email());
    }

    public void assertAdmin(AuthenticatedUser principal) {
        if (!isAdminPrincipal(principal)) {
            throw new UnauthorizedException("Administrator access is restricted.");
        }
    }

    public Set<String> getAllowedAdminEmails() {
        return allowedAdminEmails;
    }
}
