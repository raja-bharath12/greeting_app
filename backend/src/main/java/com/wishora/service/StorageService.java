package com.wishora.service;

import com.wishora.config.WishoraProperties;
import com.wishora.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/avif", "image/gif",
            "audio/mpeg", "audio/x-mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave",
            "audio/webm", "audio/ogg", "application/ogg",
            "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac", "audio/x-aac",
            "audio/flac", "audio/x-flac", "audio/3gpp", "audio/3ga", "audio/opus",
            "audio/amr", "audio/x-ms-wma", "audio/aiff", "audio/x-aiff",
            "audio/x-caf", "audio/x-matroska", "audio/midi", "audio/x-midi",
            "video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg", "video/3gpp", "video/x-msvideo"
    );
    private static final Set<String> SAFE_FALLBACK_EXTENSIONS = Set.of(
            ".mp3", ".m4a", ".mp4a", ".aac", ".wav", ".ogg", ".flac", ".webm", ".opus",
            ".wma", ".amr", ".aiff", ".aif", ".caf", ".3ga", ".mka", ".mid", ".midi",
            ".mp4", ".mov", ".m4v", ".3gp", ".avi", ".jpg", ".jpeg", ".png", ".webp", ".gif"
    );
    private static final long MAX_BYTES = 25L * 1024 * 1024;

    private final WishoraProperties properties;
    private final Path localRoot;

    public StorageService(WishoraProperties properties) throws IOException {
        this.properties = properties;
        String dir = properties.storage() != null && properties.storage().localDir() != null
                ? properties.storage().localDir() : "./storage";
        this.localRoot = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(this.localRoot);
    }

    public StoredAsset store(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("File exceeds 25MB limit.");
        }
        String rawContentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "application/octet-stream";
        String contentType = rawContentType.split(";")[0].trim();
        String originalFilename = file.getOriginalFilename();
        String rawExt = (originalFilename != null && originalFilename.contains("."))
                ? originalFilename.substring(originalFilename.lastIndexOf('.')).toLowerCase()
                : "";
        if ("application/octet-stream".equals(contentType) && SAFE_FALLBACK_EXTENSIONS.contains(rawExt)) {
            contentType = inferMimeFromExtension(rawExt);
        }
        boolean genericSafeAudio = contentType.startsWith("audio/") && !contentType.contains("html") && !contentType.contains("svg");
        if (!ALLOWED_MIME_TYPES.contains(contentType) && !genericSafeAudio) {
            throw new BadRequestException("Unsupported file type: " + contentType);
        }

        String ext = extractExtension(originalFilename, contentType);
        String key = folder + "/" + UUID.randomUUID() + ext;

        if (properties.storage() != null && properties.storage().s3Enabled()) {
            try {
                return uploadToS3(key, file.getBytes(), contentType, file.getSize());
            } catch (Exception ex) {
                log.warn("S3 upload failed ({}), falling back to local storage", ex.getMessage());
            }
        }

        try {
            Path target = localRoot.resolve(key).normalize();
            if (!target.startsWith(localRoot)) {
                throw new BadRequestException("Invalid storage path.");
            }
            Files.createDirectories(target.getParent());
            Files.write(target, file.getBytes());
            return new StoredAsset("/api/media/files/" + key, key, file.getSize(), contentType, "local-dev");
        } catch (IOException ex) {
            throw new RuntimeException("Failed to store file locally: " + ex.getMessage(), ex);
        }
    }

    public StoredAsset storeBytes(byte[] bytes, String folder, String filename, String contentType) {
        String key = folder + "/" + filename;
        if (properties.storage() != null && properties.storage().s3Enabled()) {
            try {
                return uploadToS3(key, bytes, contentType, bytes.length);
            } catch (Exception ex) {
                log.warn("S3 upload failed ({}), falling back to local storage", ex.getMessage());
            }
        }
        try {
            Path target = localRoot.resolve(key).normalize();
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
            return new StoredAsset("/api/media/files/" + key, key, (long) bytes.length, contentType, "local-dev");
        } catch (IOException ex) {
            throw new RuntimeException("Failed to store bytes: " + ex.getMessage(), ex);
        }
    }

    public void deleteAll(Collection<String> urlsOrKeys) {
        if (urlsOrKeys == null || urlsOrKeys.isEmpty()) {
            return;
        }
        urlsOrKeys.stream()
                .filter(s -> s != null && !s.isBlank())
                .distinct()
                .forEach(this::deleteAsset);
    }

    public void deleteAsset(String urlOrKey) {
        if (urlOrKey == null || urlOrKey.isBlank()) {
            return;
        }
        String trimmed = urlOrKey.trim();
        if (trimmed.contains("-dev-chime") || trimmed.startsWith("/assets/")) {
            return;
        }

        if (trimmed.startsWith("/videos/")) {
            deleteVideoFile(trimmed.substring("/videos/".length()));
            return;
        }

        String key = extractManagedStorageKey(trimmed);
        if (key == null || key.isBlank()) {
            return;
        }

        if (properties.storage() != null && properties.storage().s3Enabled()) {
            deleteFromS3(key);
        }

        try {
            Path target = localRoot.resolve(key).normalize();
            if (target.startsWith(localRoot)) {
                Files.deleteIfExists(target);
            }
        } catch (Exception ex) {
            log.warn("Failed to delete local asset {}: {}", key, ex.getMessage());
        }
    }

    public int purgeOrphanedLocalUploads(Collection<String> referencedUrlsOrKeys, Duration minAge) {
        Set<String> keepKeys = new HashSet<>();
        if (referencedUrlsOrKeys != null) {
            for (String ref : referencedUrlsOrKeys) {
                if (ref == null || ref.isBlank()) continue;
                String k = extractManagedStorageKey(ref.trim());
                if (k != null && !k.isBlank()) {
                    keepKeys.add(k.replace('\\', '/'));
                }
            }
        }
        Instant cutoff = Instant.now().minus(minAge);
        int deleted = 0;
        for (String folder : Set.of("photos", "media-videos", "music", "voice")) {
            Path dir = localRoot.resolve(folder).normalize();
            if (!dir.startsWith(localRoot) || !Files.isDirectory(dir)) {
                continue;
            }
            try (Stream<Path> walk = Files.list(dir)) {
                for (Path file : walk.toList()) {
                    if (!Files.isRegularFile(file)) continue;
                    String relKey = localRoot.relativize(file).toString().replace('\\', '/');
                    if (keepKeys.contains(relKey)) continue;
                    Instant modified = Files.getLastModifiedTime(file).toInstant();
                    if (modified.isBefore(cutoff)) {
                        if (Files.deleteIfExists(file)) {
                            deleted++;
                        }
                    }
                }
            } catch (Exception ex) {
                log.warn("Failed sweeping orphaned uploads in {}: {}", folder, ex.getMessage());
            }
        }
        return deleted;
    }

    public Path resolvePersistedVideosDir() {
        return localRoot.resolve("videos").normalize();
    }

    private void deleteVideoFile(String filename) {
        try {
            Path persistedRoot = resolvePersistedVideosDir();
            Path persistedTarget = persistedRoot.resolve(filename).normalize();
            if (persistedTarget.startsWith(persistedRoot)) {
                Files.deleteIfExists(persistedTarget);
            }

            String videoDir = properties.video() != null && properties.video().outputDir() != null
                    ? properties.video().outputDir() : "../video-engine/output";
            Path videoRoot = Paths.get(videoDir).toAbsolutePath().normalize();
            Path target = videoRoot.resolve(filename).normalize();
            if (target.startsWith(videoRoot)) {
                Files.deleteIfExists(target);
            }
        } catch (Exception ex) {
            log.warn("Failed to delete video output {}: {}", filename, ex.getMessage());
        }
    }

    private String extractManagedStorageKey(String trimmed) {
        if (trimmed.startsWith("/api/media/files/")) {
            return trimmed.substring("/api/media/files/".length());
        }
        if (trimmed.startsWith("/uploads/")) {
            return trimmed.substring("/uploads/".length());
        }
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            try {
                URI uri = URI.create(trimmed);
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
                String cfDomain = properties.storage() != null && properties.storage().cloudfrontDomain() != null
                        ? properties.storage().cloudfrontDomain().toLowerCase() : "";
                String bucket = properties.storage() != null && properties.storage().s3Bucket() != null
                        ? properties.storage().s3Bucket().toLowerCase() : "";
                boolean isManagedHost = (!cfDomain.isBlank() && host.equals(cfDomain))
                        || (!bucket.isBlank() && host.startsWith(bucket + ".s3."));
                if (isManagedHost && uri.getPath() != null) {
                    String path = uri.getPath().startsWith("/") ? uri.getPath().substring(1) : uri.getPath();
                    return path;
                }
            } catch (Exception ignored) {
                return null;
            }
            return null;
        }
        if (!trimmed.startsWith("/") && trimmed.contains("/")) {
            return trimmed;
        }
        return null;
    }

    private void deleteFromS3(String key) {
        String region = properties.storage().awsRegion() != null ? properties.storage().awsRegion() : "ap-south-1";
        String bucket = properties.storage().s3Bucket();
        if (bucket == null || bucket.isBlank()) {
            return;
        }
        try (S3Client s3 = S3Client.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build()) {
            s3.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .build());
        } catch (Exception ex) {
            log.warn("S3 delete failed for {}: {}", key, ex.getMessage());
        }
    }

    private StoredAsset uploadToS3(String key, byte[] bytes, String contentType, long size) {
        String region = properties.storage().awsRegion() != null ? properties.storage().awsRegion() : "ap-south-1";
        String bucket = properties.storage().s3Bucket();
        try (S3Client s3 = S3Client.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build()) {
            s3.putObject(PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType(contentType)
                    .build(), RequestBody.fromBytes(bytes));
        }
        String cfDomain = properties.storage().cloudfrontDomain();
        String url = (cfDomain != null && !cfDomain.isBlank())
                ? "https://" + cfDomain + "/" + key
                : "https://" + bucket + ".s3." + region + ".amazonaws.com/" + key;
        return new StoredAsset(url, key, size, contentType, "aws-s3");
    }

    private String inferMimeFromExtension(String ext) {
        return switch (ext) {
            case ".mp3" -> "audio/mpeg";
            case ".m4a", ".mp4a" -> "audio/mp4";
            case ".aac" -> "audio/aac";
            case ".wav" -> "audio/wav";
            case ".ogg" -> "audio/ogg";
            case ".flac" -> "audio/flac";
            case ".webm" -> "audio/webm";
            case ".opus" -> "audio/opus";
            case ".wma" -> "audio/x-ms-wma";
            case ".amr" -> "audio/amr";
            case ".aiff", ".aif" -> "audio/aiff";
            case ".caf" -> "audio/x-caf";
            case ".3ga" -> "audio/3gpp";
            case ".mka" -> "audio/x-matroska";
            case ".mid", ".midi" -> "audio/midi";
            case ".mp4" -> "video/mp4";
            case ".mov" -> "video/quicktime";
            case ".m4v" -> "video/x-m4v";
            case ".3gp" -> "video/3gpp";
            case ".avi" -> "video/x-msvideo";
            case ".png" -> "image/png";
            case ".webp" -> "image/webp";
            case ".gif" -> "image/gif";
            default -> "image/jpeg";
        };
    }

    private String extractExtension(String filename, String mimeType) {
        if (filename != null && filename.contains(".")) {
            return filename.substring(filename.lastIndexOf('.')).toLowerCase();
        }
        return switch (mimeType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "audio/mpeg", "audio/mp3" -> ".mp3";
            case "audio/mp4", "audio/x-m4a", "audio/m4a" -> ".m4a";
            case "audio/aac", "audio/x-aac" -> ".aac";
            case "audio/flac", "audio/x-flac" -> ".flac";
            case "audio/ogg", "application/ogg" -> ".ogg";
            case "audio/webm" -> ".webm";
            case "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave" -> ".wav";
            case "audio/opus" -> ".opus";
            case "audio/x-ms-wma" -> ".wma";
            case "audio/amr" -> ".amr";
            case "audio/aiff", "audio/x-aiff" -> ".aiff";
            case "audio/x-caf" -> ".caf";
            case "audio/3gpp", "audio/3ga" -> ".3ga";
            case "audio/x-matroska" -> ".mka";
            case "audio/midi", "audio/x-midi" -> ".mid";
            case "video/mp4" -> ".mp4";
            case "video/webm" -> ".webm";
            case "video/quicktime" -> ".mov";
            case "video/x-m4v" -> ".m4v";
            case "video/ogg" -> ".ogv";
            case "video/3gpp" -> ".3gp";
            case "video/x-msvideo" -> ".avi";
            default -> ".jpg";
        };
    }

    public Optional<LoadedAsset> loadAssetBytes(String urlOrKey, int maxBytes) {
        if (urlOrKey == null || urlOrKey.isBlank() || urlOrKey.contains("-dev-chime")) {
            return Optional.empty();
        }
        String trimmed = urlOrKey.trim();

        // Data URI support
        if (trimmed.startsWith("data:") && trimmed.contains(";base64,")) {
            try {
                int commaIdx = trimmed.indexOf(',');
                String header = trimmed.substring(5, commaIdx);
                String mime = header.split(";")[0];
                byte[] decoded = java.util.Base64.getDecoder().decode(trimmed.substring(commaIdx + 1));
                if (decoded.length <= maxBytes) {
                    return Optional.of(new LoadedAsset(decoded, mime));
                }
            } catch (Exception ignored) {
                return Optional.empty();
            }
        }

        // Local storage resolution
        String key = extractManagedStorageKey(trimmed);
        if (key != null && !key.isBlank()) {
            try {
                Path target = localRoot.resolve(key).normalize();
                if (target.startsWith(localRoot) && Files.isRegularFile(target)) {
                    long size = Files.size(target);
                    if (size > 0 && size <= maxBytes) {
                        String mime = Files.probeContentType(target);
                        if (mime == null || mime.isBlank() || "application/octet-stream".equalsIgnoreCase(mime)) {
                            String ext = key.contains(".") ? key.substring(key.lastIndexOf('.')).toLowerCase() : "";
                            mime = inferMimeFromExtension(ext);
                        }
                        return Optional.of(new LoadedAsset(Files.readAllBytes(target), mime));
                    }
                }
            } catch (Exception ex) {
                log.debug("Could not read local asset {}: {}", key, ex.getMessage());
            }
        }

        // Remote HTTP/HTTPS asset fetch (e.g., S3/CloudFront/stock tracks/external URLs)
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            try {
                HttpClient client = HttpClient.newBuilder()
                        .followRedirects(HttpClient.Redirect.NORMAL)
                        .connectTimeout(Duration.ofSeconds(5))
                        .build();
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(trimmed))
                        .timeout(Duration.ofSeconds(8))
                        .header("User-Agent", "Wishora-Keepsake-Exporter/1.0")
                        .GET()
                        .build();
                HttpResponse<InputStream> res = client.send(req, HttpResponse.BodyHandlers.ofInputStream());
                if (res.statusCode() >= 200 && res.statusCode() < 300) {
                    try (InputStream in = res.body()) {
                        byte[] data = in.readNBytes(maxBytes + 1);
                        if (data.length > 0 && data.length <= maxBytes) {
                            String mime = res.headers().firstValue("Content-Type")
                                    .map(v -> v.split(";")[0].trim())
                                    .orElse(null);
                            if (mime == null || mime.isBlank() || "application/octet-stream".equalsIgnoreCase(mime)) {
                                String pathPart = URI.create(trimmed).getPath();
                                String ext = pathPart != null && pathPart.contains(".")
                                        ? pathPart.substring(pathPart.lastIndexOf('.')).toLowerCase()
                                        : "";
                                mime = inferMimeFromExtension(ext);
                            }
                            return Optional.of(new LoadedAsset(data, mime));
                        }
                    }
                }
            } catch (Exception ex) {
                log.debug("Could not fetch remote asset {}: {}", trimmed, ex.getMessage());
            }
        }

        return Optional.empty();
    }

    public record StoredAsset(String url, String key, Long sizeBytes, String mimeType, String mode) {}
    public record LoadedAsset(byte[] bytes, String contentType) {}
}
