package com.wishora.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final WishoraProperties properties;

    public WebConfig(WishoraProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String localDir = properties.storage() != null && properties.storage().localDir() != null
                ? properties.storage().localDir() : "./storage";
        Path storagePath = Paths.get(localDir).toAbsolutePath().normalize();
        registry.addResourceHandler("/uploads/**", "/api/media/files/**")
                .addResourceLocations(storagePath.toUri().toString());

        String videoDir = properties.video() != null && properties.video().outputDir() != null
                ? properties.video().outputDir() : "../video-engine/output";
        Path videoPath = Paths.get(videoDir).toAbsolutePath().normalize();
        registry.addResourceHandler("/videos/**")
                .addResourceLocations(videoPath.toUri().toString());
    }
}
