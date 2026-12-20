package com.wishora.config;

import com.wishora.service.OfflineExportService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;
import org.springframework.web.servlet.resource.ResourceResolverChain;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final Logger log = LoggerFactory.getLogger(WebConfig.class);
    private static final Pattern RENDERED_VIDEO_PATTERN = Pattern.compile("^wishora-(\\d+)-[A-Za-z0-9_-]+\\.mp4$");

    private final WishoraProperties properties;
    private final ObjectProvider<OfflineExportService> offlineExportServiceProvider;
    private final ConcurrentHashMap<String, Object> videoRenderLocks = new ConcurrentHashMap<>();

    public WebConfig(
            WishoraProperties properties,
            ObjectProvider<OfflineExportService> offlineExportServiceProvider
    ) {
        this.properties = properties;
        this.offlineExportServiceProvider = offlineExportServiceProvider;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        Set<String> origins = new LinkedHashSet<>();
        if (properties.cors() != null && properties.cors().allowedOrigins() != null
                && !properties.cors().allowedOrigins().isBlank()) {
            Arrays.stream(properties.cors().allowedOrigins().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isBlank() && !"*".equals(s))
                    .forEach(origins::add);
        }
        if (properties.publicBaseUrl() != null && !properties.publicBaseUrl().isBlank()) {
            origins.add(properties.publicBaseUrl().trim().replaceAll("/+$", ""));
        }
        if (origins.isEmpty()) {
            origins.add("http://localhost:5173");
            origins.add("https://greeting-app-alpha.vercel.app");
        }
        registry.addMapping("/**")
                .allowedOriginPatterns(new ArrayList<>(origins).toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Authorization", "Content-Type", "Accept", "X-Greeting-Password", "X-Message-Passcode", "X-Requested-With")
                .exposedHeaders("Content-Disposition")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String localDir = properties.storage() != null && properties.storage().localDir() != null
                ? properties.storage().localDir() : "./storage";
        Path storagePath = Paths.get(localDir).toAbsolutePath().normalize();
        registry.addResourceHandler("/uploads/**", "/api/media/files/**")
                .addResourceLocations(storagePath.toUri().toString());

        Path persistedVideoPath = storagePath.resolve("videos").normalize();
        String videoDir = properties.video() != null && properties.video().outputDir() != null
                ? properties.video().outputDir() : "../video-engine/output";
        Path videoPath = Paths.get(videoDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(persistedVideoPath);
            Files.createDirectories(videoPath);
        } catch (IOException ex) {
            log.debug("Unable to pre-create video directories: {}", ex.getMessage());
        }

        registry.addResourceHandler("/videos/**")
                .addResourceLocations(persistedVideoPath.toUri().toString(), videoPath.toUri().toString())
                .resourceChain(false)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource resolveResourceInternal(
                            HttpServletRequest request,
                            String requestPath,
                            List<? extends Resource> locations,
                            ResourceResolverChain chain
                    ) {
                        Resource existing = super.resolveResourceInternal(request, requestPath, locations, chain);
                        if (existing != null && existing.exists()) {
                            return existing;
                        }
                        if (requestPath == null || requestPath.isBlank()) {
                            return existing;
                        }
                        String cleanName = requestPath.startsWith("/") ? requestPath.substring(1) : requestPath;
                        if (cleanName.contains("/") || cleanName.contains("\\")) {
                            return existing;
                        }
                        Matcher matcher = RENDERED_VIDEO_PATTERN.matcher(cleanName);
                        if (!matcher.matches()) {
                            return existing;
                        }
                        Path target = persistedVideoPath.resolve(cleanName).normalize();
                        if (!target.startsWith(persistedVideoPath)) {
                            return existing;
                        }
                        OfflineExportService exporter = offlineExportServiceProvider.getIfAvailable();
                        if (exporter == null) {
                            return existing;
                        }
                        Object lock = videoRenderLocks.computeIfAbsent(cleanName, k -> new Object());
                        synchronized (lock) {
                            try {
                                Resource rechecked = super.resolveResourceInternal(request, requestPath, locations, chain);
                                if (rechecked != null && rechecked.exists()) {
                                    return rechecked;
                                }
                                Long greetingId = Long.parseLong(matcher.group(1));
                                byte[] mp4 = exporter.exportVideoMp4ByGreetingId(greetingId);
                                if (mp4 != null && mp4.length > 0) {
                                    Files.createDirectories(persistedVideoPath);
                                    Path tmp = Files.createTempFile(persistedVideoPath, "render-", ".tmp");
                                    Files.write(tmp, mp4);
                                    Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING);
                                    return new FileSystemResource(target);
                                }
                            } catch (Exception ex) {
                                log.warn("On-demand video recovery failed for {}: {}", cleanName, ex.getMessage());
                            } finally {
                                videoRenderLocks.remove(cleanName, lock);
                            }
                        }
                        return existing;
                    }
                });
    }
}
