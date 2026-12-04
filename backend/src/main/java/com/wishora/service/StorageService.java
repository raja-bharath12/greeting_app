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
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/avif", "image/gif",
            "audio/mpeg", "audio/mp3", "audio/wav", "audio/webm", "audio/ogg", "video/mp4"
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
        if (!ALLOWED_MIME_TYPES.contains(contentType)) {
            throw new BadRequestException("Unsupported file type: " + contentType);
        }

        String ext = extractExtension(file.getOriginalFilename(), contentType);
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
            return new StoredAsset("/uploads/" + key, key, file.getSize(), contentType, "local-dev");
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
            return new StoredAsset("/uploads/" + key, key, (long) bytes.length, contentType, "local-dev");
        } catch (IOException ex) {
            throw new RuntimeException("Failed to store bytes: " + ex.getMessage(), ex);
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

    private String extractExtension(String filename, String mimeType) {
        if (filename != null && filename.contains(".")) {
            return filename.substring(filename.lastIndexOf('.')).toLowerCase();
        }
        return switch (mimeType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "audio/mpeg", "audio/mp3" -> ".mp3";
            case "audio/wav" -> ".wav";
            case "video/mp4" -> ".mp4";
            default -> ".jpg";
        };
    }

    public record StoredAsset(String url, String key, Long sizeBytes, String mimeType, String mode) {}
}
