package com.wishora.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class LinkExpiryScheduler {

    private static final Logger log = LoggerFactory.getLogger(LinkExpiryScheduler.class);
    private final GreetingService greetingService;

    public LinkExpiryScheduler(GreetingService greetingService) {
        this.greetingService = greetingService;
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 15_000)
    public void cleanupExpiredLinks() {
        try {
            int purged = greetingService.purgeExpiredLinks();
            if (purged > 0) {
                log.info("Purged {} expired greeting(s) and their uploaded media assets.", purged);
            }
        } catch (Exception ex) {
            log.warn("Expired link cleanup sweep encountered an error: {}", ex.getMessage());
        }
    }
}
