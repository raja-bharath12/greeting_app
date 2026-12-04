package com.wishora.security;

import com.wishora.config.WishoraProperties;
import com.wishora.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationMs;

    public JwtService(WishoraProperties properties) {
        String rawSecret = properties.jwt() != null && properties.jwt().secret() != null
                ? properties.jwt().secret()
                : "wishora-dev-jwt-secret-change-in-production-min-32-chars";
        if (rawSecret.length() < 32) {
            rawSecret = rawSecret + "00000000000000000000000000000000";
        }
        this.secretKey = Keys.hmacShaKeyFor(rawSecret.substring(0, 32).getBytes(StandardCharsets.UTF_8));
        this.expirationMs = properties.jwt() != null && properties.jwt().expirationMs() > 0
                ? properties.jwt().expirationMs()
                : 604800000L;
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
