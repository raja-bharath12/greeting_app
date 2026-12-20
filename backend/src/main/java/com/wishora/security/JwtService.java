package com.wishora.security;

import com.wishora.config.WishoraProperties;
import com.wishora.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final String DEV_DEFAULT_SECRET = "wishora-dev-jwt-secret-change-in-production-min-32-chars";

    private final SecretKey secretKey;
    private final long expirationMs;

    public JwtService(WishoraProperties properties, Environment environment) {
        boolean isProd = environment != null && environment.acceptsProfiles(Profiles.of("prod"));
        String configured = properties.jwt() != null ? properties.jwt().secret() : null;
        String rawSecret = configured != null ? configured.trim() : "";

        if (isProd) {
            if (rawSecret.isBlank() || DEV_DEFAULT_SECRET.equals(rawSecret) || rawSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
                throw new IllegalStateException(
                        "WISHORA_JWT_SECRET must be explicitly set to a strong secret of at least 32 bytes in production."
                );
            }
        } else if (rawSecret.isBlank()) {
            log.warn("Using default development JWT secret. Set WISHORA_JWT_SECRET before deploying to production.");
            rawSecret = DEV_DEFAULT_SECRET;
        }

        byte[] keyBytes = rawSecret.getBytes(StandardCharsets.UTF_8);
        // Hash only if shorter than 32 bytes in dev; otherwise preserve full secret entropy (up to 64+ bytes)
        if (keyBytes.length < 32) {
            if (isProd) {
                throw new IllegalStateException("WISHORA_JWT_SECRET must be at least 32 bytes in production.");
            }
            keyBytes = sha256(keyBytes);
        }
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = properties.jwt() != null && properties.jwt().expirationMs() > 0
                ? properties.jwt().expirationMs()
                : 604800000L;
    }

    private static byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("name", user.getName())
                .claim("role", user.getRole())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(secretKey)
                .compact();
    }

    public AuthenticatedUser parseToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        Long userId = Long.parseLong(claims.getSubject());
        String email = claims.get("email", String.class);
        String name = claims.get("name", String.class);
        String role = claims.get("role", String.class);
        return new AuthenticatedUser(userId, email, name, role != null ? role : "USER");
    }
}
