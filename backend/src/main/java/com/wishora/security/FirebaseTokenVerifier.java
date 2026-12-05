package com.wishora.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import com.wishora.config.WishoraProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FirebaseTokenVerifier {

    public record VerifiedFirebaseUser(String uid, String email, boolean emailVerified, String name, String picture) {}

    private static final Logger log = LoggerFactory.getLogger(FirebaseTokenVerifier.class);
    private static final String FIREBASE_CERTS_URL =
            "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

    private final WishoraProperties properties;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate = new RestTemplate();

    private boolean adminInitialized = false;
    private boolean publicCertVerifierEnabled = false;
    private final Map<String, PublicKey> cachedCerts = new ConcurrentHashMap<>();
    private volatile Instant certsExpiresAt = Instant.EPOCH;

    public FirebaseTokenVerifier(WishoraProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    public void init() {
        if (properties.firebase() == null || !properties.firebase().enabled()) {
            return;
        }
        String projectId = properties.firebase().projectId();
        if (projectId == null || projectId.isBlank()) {
            log.warn("FIREBASE_ENABLED=true but FIREBASE_PROJECT_ID is empty; Firebase auth disabled.");
            return;
        }

        try {
            if (FirebaseApp.getApps().isEmpty()) {
                FirebaseOptions options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.getApplicationDefault())
                        .setProjectId(projectId)
                        .build();
                FirebaseApp.initializeApp(options);
            }
            adminInitialized = true;
            log.info("Firebase Admin SDK initialized for project {}", projectId);
        } catch (Exception ex) {
            publicCertVerifierEnabled = true;
            log.info("Firebase Admin ADC not present ({}); enabled public-certificate Firebase ID token verification for project {}",
                    ex.getMessage(), projectId);
        }
    }

    public boolean isFirebaseEnabled() {
        return adminInitialized || publicCertVerifierEnabled;
    }

    public Optional<VerifiedFirebaseUser> verify(String idToken) {
        if (idToken == null || idToken.isBlank() || !isFirebaseEnabled()) {
            return Optional.empty();
        }
        if (adminInitialized) {
            try {
                FirebaseToken token = FirebaseAuth.getInstance().verifyIdToken(idToken);
                return Optional.of(new VerifiedFirebaseUser(
                        token.getUid(),
                        token.getEmail(),
                        Boolean.TRUE.equals(token.isEmailVerified()),
                        token.getName(),
                        token.getPicture()
                ));
            } catch (Exception ex) {
                log.warn("Firebase Admin token verification failed: {}", ex.getMessage());
                return Optional.empty();
            }
        }
        return verifyWithGoogleCerts(idToken);
    }

    private Optional<VerifiedFirebaseUser> verifyWithGoogleCerts(String idToken) {
        try {
            String[] parts = idToken.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            Map<String, Object> header = objectMapper.readValue(headerJson, new TypeReference<>() {});
            String kid = header.get("kid") != null ? header.get("kid").toString() : null;
            if (kid == null || kid.isBlank()) {
                return Optional.empty();
            }

            PublicKey key = getPublicKey(kid);
            if (key == null) {
                return Optional.empty();
            }

            String projectId = properties.firebase().projectId().trim();
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer("https://securetoken.google.com/" + projectId)
                    .requireAudience(projectId)
                    .build()
                    .parseSignedClaims(idToken)
                    .getPayload();

            String uid = claims.getSubject();
            String email = claims.get("email", String.class);
            if (uid == null || uid.isBlank() || email == null || email.isBlank()) {
                return Optional.empty();
            }
            boolean emailVerified = Boolean.TRUE.equals(claims.get("email_verified", Boolean.class));
            String name = claims.get("name", String.class);
            String picture = claims.get("picture", String.class);
            return Optional.of(new VerifiedFirebaseUser(uid, email, emailVerified, name, picture));
        } catch (Exception ex) {
            log.warn("Firebase public-cert token verification failed: {}", ex.getMessage());
            return Optional.empty();
        }
    }

    private synchronized PublicKey getPublicKey(String kid) throws Exception {
        if (Instant.now().isAfter(certsExpiresAt) || !cachedCerts.containsKey(kid)) {
            ResponseEntity<String> res = restTemplate.getForEntity(FIREBASE_CERTS_URL, String.class);
            if (res.getStatusCode().is2xxSuccessful() && res.getBody() != null) {
                Map<String, String> pemMap = objectMapper.readValue(res.getBody(), new TypeReference<>() {});
                CertificateFactory cf = CertificateFactory.getInstance("X.509");
                cachedCerts.clear();
                for (var entry : pemMap.entrySet()) {
                    try (var in = new ByteArrayInputStream(entry.getValue().getBytes(StandardCharsets.UTF_8))) {
                        X509Certificate cert = (X509Certificate) cf.generateCertificate(in);
                        cachedCerts.put(entry.getKey(), cert.getPublicKey());
                    }
                }
                long maxAge = res.getHeaders().getCacheControl() != null ? 3600 : 1800;
                certsExpiresAt = Instant.now().plusSeconds(maxAge);
            }
        }
        return cachedCerts.get(kid);
    }
}
