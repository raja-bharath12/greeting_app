package com.wishora.security;

import com.wishora.entity.User;
import com.wishora.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

@Component
public class AuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final FirebaseTokenVerifier firebaseTokenVerifier;
    private final UserRepository userRepository;
    private final AdminAuthorizationService adminAuthorizationService;

    public AuthFilter(
            JwtService jwtService,
            FirebaseTokenVerifier firebaseTokenVerifier,
            UserRepository userRepository,
            AdminAuthorizationService adminAuthorizationService
    ) {
        this.jwtService = jwtService;
        this.firebaseTokenVerifier = firebaseTokenVerifier;
        this.userRepository = userRepository;
        this.adminAuthorizationService = adminAuthorizationService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            AuthLookupResult lookup = authenticateToken(token);
            if (lookup.blocked()) {
                if (!isPublicPath(request.getRequestURI())) {
                    writeBlockedResponse(response, lookup.blockedReason());
                    return;
                }
            } else if (lookup.principal() != null) {
                AuthenticatedUser principal = lookup.principal();
                var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + principal.role()));
                var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        filterChain.doFilter(request, response);
    }

    private AuthLookupResult authenticateToken(String token) {
        try {
            AuthenticatedUser jwtUser = jwtService.parseToken(token);
            Optional<User> dbUserOpt = userRepository.findById(jwtUser.userId());
            if (dbUserOpt.isEmpty()) {
                return AuthLookupResult.empty();
            }
            User dbUser = dbUserOpt.get();
            if (dbUser.isBlocked()) {
                return AuthLookupResult.blocked(dbUser.getBlockedReason());
            }
            String effectiveRole = adminAuthorizationService.resolveEffectiveRole(dbUser);
            return AuthLookupResult.ok(new AuthenticatedUser(
                    dbUser.getId(),
                    dbUser.getEmail(),
                    dbUser.getName(),
                    effectiveRole
            ));
        } catch (Exception ignored) {
            // Try Firebase ID token if configured
            if (firebaseTokenVerifier.isFirebaseEnabled()) {
                return firebaseTokenVerifier.verify(token).map(fb -> {
                    String normalizedEmail = fb.email().trim().toLowerCase();
                    User user = userRepository.findByFirebaseUid(fb.uid())
                            .or(() -> userRepository.findByEmail(normalizedEmail))
                            .map(existing -> {
                                String expectedRole = adminAuthorizationService.resolveRoleForVerifiedGoogleLogin(
                                        normalizedEmail, fb.emailVerified());
                                if (!expectedRole.equals(existing.getRole())) {
                                    existing.setRole(expectedRole);
                                    return userRepository.save(existing);
                                }
                                return existing;
                            })
                            .orElseGet(() -> {
                                User created = new User();
                                created.setFirebaseUid(fb.uid());
                                created.setEmail(normalizedEmail);
                                created.setName(fb.name() != null && !fb.name().isBlank() ? fb.name() : normalizedEmail);
                                created.setAvatarUrl(fb.picture());
                                created.setRole(adminAuthorizationService.resolveRoleForVerifiedGoogleLogin(
                                        normalizedEmail, fb.emailVerified()));
                                return userRepository.save(created);
                            });
                    if (user.isBlocked()) {
                        return AuthLookupResult.blocked(user.getBlockedReason());
                    }
                    String effectiveRole = adminAuthorizationService.resolveEffectiveRole(user);
                    return AuthLookupResult.ok(new AuthenticatedUser(
                            user.getId(),
                            user.getEmail(),
                            user.getName(),
                            effectiveRole
                    ));
                }).orElse(AuthLookupResult.empty());
            }
            return AuthLookupResult.empty();
        }
    }

    private boolean isPublicPath(String uri) {
        if (uri == null) return false;
        return uri.startsWith("/api/public/")
                || uri.startsWith("/share/")
                || uri.startsWith("/api/health")
                || uri.startsWith("/api/occasions")
                || uri.startsWith("/api/themes")
                || uri.startsWith("/api/music")
                || uri.equals("/api/auth/login")
                || uri.equals("/api/auth/register")
                || uri.equals("/api/auth/firebase")
                || uri.equals("/api/auth/google")
                || uri.equals("/api/auth/config")
                || uri.equals("/api/auth/forgot-password")
                || uri.equals("/api/auth/reset-password");
    }

    private void writeBlockedResponse(HttpServletResponse response, String reason) throws IOException {
        String msg = "Your account has been suspended by an administrator."
                + (reason != null && !reason.isBlank() ? " Reason: " + reason : "");
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        String escaped = msg.replace("\\", "\\\\").replace("\"", "\\\"");
        response.getWriter().write("{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"" + escaped + "\"}");
    }

    private record AuthLookupResult(AuthenticatedUser principal, boolean blocked, String blockedReason) {
        static AuthLookupResult empty() {
            return new AuthLookupResult(null, false, null);
        }
        static AuthLookupResult ok(AuthenticatedUser principal) {
            return new AuthLookupResult(principal, false, null);
        }
        static AuthLookupResult blocked(String reason) {
            return new AuthLookupResult(null, true, reason);
        }
    }
}
