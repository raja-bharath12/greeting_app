package com.wishora.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_TRACKED_KEYS = 20_000;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();
    private final AtomicLong lastEvictMinute = new AtomicLong(0);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String method = request.getMethod();
        RateRule rule = resolveRule(path, method);
        if (rule != null) {
            long currentMinute = Instant.now().getEpochSecond() / 60;
            maybeEvictExpired(currentMinute);

            String clientIp = extractClientIp(request);
            String clientKey = clientIp + ":" + rule.bucket();
            WindowCounter counter = counters.compute(clientKey, (k, existing) -> {
                if (existing == null || existing.minute != currentMinute) {
                    return new WindowCounter(currentMinute, new AtomicInteger(1));
                }
                existing.count.incrementAndGet();
                return existing;
            });
            if (counter.count.get() > rule.limitPerMinute()) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType("application/json");
                response.setHeader("Retry-After", "60");
                response.getWriter().write("{\"status\":429,\"message\":\"Too many requests. Please wait a minute and try again.\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private RateRule resolveRule(String path, String method) {
        if (path == null) return null;
        if (path.startsWith("/api/auth/")) return new RateRule("auth", 30);
        if (path.startsWith("/api/ai/")) return new RateRule("ai", 25);
        if ("POST".equalsIgnoreCase(method) && path.equals("/api/media/upload")) {
            return new RateRule("upload", 40);
        }
        if ("POST".equalsIgnoreCase(method) && path.startsWith("/api/public/greetings/")
                && (path.endsWith("/reactions") || path.endsWith("/rsvp"))) {
            return new RateRule("pub-react", 25);
        }
        if ("POST".equalsIgnoreCase(method) && path.startsWith("/api/public/message-links/")
                && path.endsWith("/responses")) {
            return new RateRule("pub-msg", 20);
        }
        return null;
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            String first = forwarded.split(",")[0].trim();
            if (!first.isEmpty() && first.length() <= 64) {
                return first;
            }
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank() && realIp.length() <= 64) {
            return realIp.trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private void maybeEvictExpired(long currentMinute) {
        long prev = lastEvictMinute.get();
        if (currentMinute > prev && lastEvictMinute.compareAndSet(prev, currentMinute)) {
            counters.entrySet().removeIf(e -> e.getValue().minute < currentMinute);
        }
        if (counters.size() > MAX_TRACKED_KEYS) {
            counters.clear();
        }
    }

    private record RateRule(String bucket, int limitPerMinute) {}
    private record WindowCounter(long minute, AtomicInteger count) {}
}
