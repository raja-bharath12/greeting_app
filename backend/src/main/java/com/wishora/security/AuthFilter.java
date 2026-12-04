package com.wishora.security;

import com.wishora.entity.User;
import com.wishora.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class AuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final FirebaseTokenVerifier firebaseTokenVerifier;
    private final UserRepository userRepository;

    public AuthFilter(JwtService jwtService, FirebaseTokenVerifier firebaseTokenVerifier, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.firebaseTokenVerifier = firebaseTokenVerifier;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            AuthenticatedUser principal = authenticateToken(token);
            if (principal != null) {
                var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + principal.role()));
                var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        filterChain.doFilter(request, response);
    }

    private AuthenticatedUser authenticateToken(String token) {
        try {
            return jwtService.parseToken(token);
        } catch (Exception ignored) {
            // Try Firebase ID token if configured
            if (firebaseTokenVerifier.isFirebaseEnabled()) {
                return firebaseTokenVerifier.verify(token).map(fb -> {
                    String normalizedEmail = fb.email().trim().toLowerCase();
                    User user = userRepository.findByFirebaseUid(fb.uid())
                            .or(() -> userRepository.findByEmail(normalizedEmail))
                            .orElseGet(() -> {
                                User created = new User();
                                created.setFirebaseUid(fb.uid());
                                created.setEmail(normalizedEmail);
                                created.setName(fb.name() != null && !fb.name().isBlank() ? fb.name() : normalizedEmail);
                                created.setAvatarUrl(fb.picture());
                                return userRepository.save(created);
                            });
                    return new AuthenticatedUser(user.getId(), user.getEmail(), user.getName(), user.getRole());
                }).orElse(null);
            }
            return null;
        }
    }
}
