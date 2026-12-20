package com.wishora.config;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.entity.*;
import com.wishora.repository.*;
import com.wishora.security.AdminAuthorizationService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Configuration
public class SeedDataConfig {

    @Bean
    CommandLineRunner seedWishoraDatabase(
            UserRepository userRepo,
            OccasionRepository occasionRepo,
            MusicTrackRepository musicRepo,
            ThemeRepository themeRepo,
            GreetingRepository greetingRepo,
            SharedLinkRepository sharedLinkRepo,
            GreetingReactionRepository reactionRepo,
            PasswordEncoder passwordEncoder,
            ObjectMapper objectMapper,
            AdminAuthorizationService adminAuthorizationService
    ) {
        return args -> {
            User demoUser = userRepo.findByEmail("demo@wishora.com").orElseGet(() -> {
                User u = new User();
                u.setName("Aarav Sharma");
                u.setEmail("demo@wishora.com");
                u.setPasswordHash(passwordEncoder.encode("Wishora123!"));
                u.setRole("USER");
                u.setSubscriptionPlan("PREMIUM");
                return userRepo.save(u);
            });

            // Demote any legacy or non-allowlisted admin accounts (e.g., admin@wishora.com)
            for (User existingUser : userRepo.findAll()) {
                boolean allowedAdmin = adminAuthorizationService.isAllowedAdminEmail(existingUser.getEmail())
                        && existingUser.getFirebaseUid() != null
                        && !existingUser.getFirebaseUid().startsWith("google-dev-");
                if ("ADMIN".equalsIgnoreCase(existingUser.getRole()) && !allowedAdmin) {
                    existingUser.setRole("USER");
                    userRepo.save(existingUser);
                } else if (allowedAdmin && !"ADMIN".equalsIgnoreCase(existingUser.getRole()) && !existingUser.isBlocked()) {
                    existingUser.setRole("ADMIN");
                    userRepo.save(existingUser);
                }
            }

            // Idempotent music tracks seeding
            List<MusicTrack> desiredTracks = List.of(
                    track("Golden Celebration", "Wishora Studio", "Joyful", "birthday", 45, "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3", false),
                    track("Velvet Heartbeat", "Aria Strings", "Romantic", "love", 60, "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3", false),
                    track("Starlight Memories", "Nikhil Varma", "Emotional", "friendship", 50, "https://cdn.pixabay.com/download/audio/2022/02/22/audio_d1718ab41b.mp3", false),
                    track("Diwali Lanterns", "Sitar & Flute", "Festive", "diwali", 40, "https://cdn.pixabay.com/download/audio/2022/10/25/audio_946f6a3c74.mp3", false),
                    track("Royal Wedding March", "Grand Orchestra", "Majestic", "wedding", 55, "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3", true),
                    track("Pongal Harvest Joy", "Nadaswaram Fusion", "Festive", "pongal", 40, "https://cdn.pixabay.com/download/audio/2021/11/25/audio_91b32e02f9.mp3", false),
                    track("Victory Horizon", "Apex Synth", "Inspirational", "graduation", 45, "https://cdn.pixabay.com/download/audio/2022/08/02/audio_884fe92c21.mp3", true),
                    track("Winter Snowfall Bells", "Carol Ensemble", "Warm", "christmas", 50, "https://cdn.pixabay.com/download/audio/2022/11/22/audio_febc508520.mp3", false),
                    track("Midnight Champagne Pulse", "Neon Brass", "Energetic", "new-year", 45, "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3", false),
                    track("Cloud Lullaby", "Harp & Celesta", "Gentle", "baby-shower", 48, "https://cdn.pixabay.com/download/audio/2022/02/22/audio_d1718ab41b.mp3", false),
                    track("Crescent Oud Breeze", "Al-Noor Acoustic", "Serene", "eid", 52, "https://cdn.pixabay.com/download/audio/2022/10/25/audio_946f6a3c74.mp3", false),
                    track("Onam Chenda Harmony", "Kerala Strings", "Festive", "onam", 44, "https://cdn.pixabay.com/download/audio/2021/11/25/audio_91b32e02f9.mp3", false),
                    track("Holi Dhol & Colors", "Rang Fusion", "Joyful", "holi", 42, "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3", false),
                    track("Calm Tea Garden", "Botanical Piano", "Gentle", "get-well", 54, "https://cdn.pixabay.com/download/audio/2022/02/22/audio_d1718ab41b.mp3", false),
                    track("Monsoon Rain Acoustic", "Chai Strings", "Nostalgic", "miss-you", 52, "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3", false)
            );
            for (MusicTrack m : desiredTracks) {
                MusicTrack existing = musicRepo.findByTitleIgnoreCase(m.getTitle()).orElse(null);
                if (existing == null) {
                    MusicTrack saved = musicRepo.save(m);
                    saved.setAudioUrl("/api/music/tracks/" + saved.getId() + "/audio");
                    musicRepo.save(saved);
                } else if (existing.getAudioUrl() == null
                        || existing.getAudioUrl().isBlank()
                        || existing.getAudioUrl().contains("cdn.pixabay.com")) {
                    existing.setAudioUrl("/api/music/tracks/" + existing.getId() + "/audio");
                    musicRepo.save(existing);
                }
            }

            List<MusicTrack> tracks = musicRepo.findAll();
            MusicTrack defaultTrack = tracks.isEmpty() ? null : tracks.get(0);
            Map<String, MusicTrack> trackByTag = new LinkedHashMap<>();
            for (MusicTrack mt : tracks) {
                trackByTag.putIfAbsent(mt.getOccasionTag(), mt);
            }

            // Idempotent occasion seeding (24 occasions)
            List<Occasion> desiredOccasions = List.of(
                    occasion("birthday", "Birthday", "Celebrate another luminous year with animated surprises, candles, and memory reels.", "Celebration", "Cake", 1, "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80"),
                    occasion("anniversary", "Anniversary", "Honour timeless milestones, shared journeys, and romantic moments.", "Love", "HeartHandshake", 2, "https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&q=80"),
                    occasion("wedding", "Wedding", "Royal invitations, couple storybooks, and heartfelt blessings.", "Milestone", "Gem", 3, "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80"),
                    occasion("friendship", "Friendship", "Relive unforgettable inside jokes, road trips, and golden memories.", "Bond", "Users", 4, "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80"),
                    occasion("love", "Valentine's & Love", "Romantic confessions, proposals, and cinematic love letters.", "Love", "Heart", 5, "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80"),
                    occasion("graduation", "Graduation", "Applaud hard-earned achievements and bold new horizons.", "Achievement", "GraduationCap", 6, "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80"),
                    occasion("diwali", "Diwali", "Festival of lights with glowing diyas, fireworks, and warm blessings.", "Festival", "Flame", 7, "https://images.unsplash.com/photo-1574265932494-90f357432a99?auto=format&fit=crop&w=800&q=80"),
                    occasion("pongal", "Pongal", "Traditional harvest warmth in Tamil & South Indian heritage motifs.", "Festival", "Sun", 8, "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"),
                    occasion("christmas", "Christmas", "Snowfall magic, festive carols, and unwrapped holiday cheer.", "Festival", "TreePine", 9, "https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=800&q=80"),
                    occasion("new-year", "New Year", "Midnight countdowns, champagne sparkles, and fresh beginnings.", "Festival", "Sparkles", 10, "https://images.unsplash.com/photo-1467810563316-b5476525c0f9?auto=format&fit=crop&w=800&q=80"),
                    occasion("family", "Family Wishes", "Heartfelt tributes for parents, siblings, and cherished elders.", "Bond", "Home", 11, "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=800&q=80"),
                    occasion("thank-you", "Thank You", "Express sincere gratitude with elegance and personal storytelling.", "Appreciation", "Award", 12, "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=800&q=80"),
                    occasion("congratulations", "Congratulations", "Celebrate promotions, new homes, and big wins in style.", "Achievement", "Trophy", 13, "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80"),
                    occasion("baby-shower", "Baby Shower", "Welcome little miracles with pastel clouds, lullabies, and keepsake wishes.", "Milestone", "Baby", 14, "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=800&q=80"),
                    occasion("housewarming", "Housewarming", "Bless new thresholds, sunlit courtyards, and warm gatherings.", "Milestone", "Key", 15, "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"),
                    occasion("eid", "Eid & Festive", "Moonlit crescent elegance, lanterns, and heartfelt festive peace.", "Festival", "Moon", 16, "https://images.unsplash.com/photo-1564121211835-e88c852648ab?auto=format&fit=crop&w=800&q=80"),
                    occasion("mothers-fathers-day", "Mother's & Father's Day", "Honour parents with heartfelt tribute chapters, botanical warmth, and family photos.", "Bond", "HeartHandshake", 17, "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?auto=format&fit=crop&w=800&q=80"),
                    occasion("raksha-bandhan", "Raksha Bandhan & Siblings", "Celebrate sibling bonds with royal silk rakhis, mixtape memories, and shagun envelopes.", "Bond", "Users", 18, "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80"),
                    occasion("onam", "Onam & Vishu", "Kerala harvest grandeur with Pookalam floral patterns, kasavu silk, and lamp lighting.", "Festival", "Sun", 19, "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"),
                    occasion("holi", "Holi", "Vibrant festival of colors featuring interactive gulal splash bursts and joyful energy.", "Festival", "Sparkles", 20, "https://images.unsplash.com/photo-1551731409-43eb3e517a1a?auto=format&fit=crop&w=800&q=80"),
                    occasion("get-well", "Get Well Soon", "Soothing botanical comfort, warm tea notes, and uplifting wishes for speedy recovery.", "Appreciation", "Heart", 21, "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80"),
                    occasion("farewell-retirement", "Farewell & Retirement", "Honour remarkable chapters, shared milestones, and exciting new horizons ahead.", "Milestone", "Award", 22, "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80"),
                    occasion("miss-you", "Miss You & Distance", "Bridge the miles with twin-star constellations, cozy rain themes, and secret notes.", "Love", "Moon", 23, "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80"),
                    occasion("teachers-day", "Teachers' & Mentor Day", "Express timeless gratitude to teachers and mentors with golden quill & wisdom scrolls.", "Appreciation", "GraduationCap", 24, "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80")
            );

            Map<String, Occasion> occMap = new LinkedHashMap<>();
            for (Occasion candidate : desiredOccasions) {
                Occasion persisted = occasionRepo.findBySlug(candidate.getSlug())
                        .orElseGet(() -> occasionRepo.save(candidate));
                occMap.put(persisted.getSlug(), persisted);
            }

            // Idempotent theme seeding (75 unique themes across 24 occasions)
            List<Theme> desiredThemes = List.of(
                    // BIRTHDAY (6)
                    theme(objectMapper, occMap.get("birthday"), "royal-gold", "Royal Gold", "Black velvet backdrop with gilded gold filigree frame, aurora glow, and regal serif typography.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#0f0c14", "radial-gradient(circle at 20% 20%, #2d1b4e 0%, #0f0c14 60%, #1a1205 100%)", "#d4af37", "#f59e0b", "confetti", "aurora", "cake-sparkle", "bokeh", "royal-frame", "centered", "GIFT_BOX", "Playfair Display", null),
                    theme(objectMapper, occMap.get("birthday"), "pink-dream", "Pink Dream", "Blush rose petals, dreamy pastel split-showcase, and interactive golden scratch-card reveal.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#fff1f5", "linear-gradient(135deg, #fff1f5 0%, #ffe4e6 50%, #fdf4ff 100%)", "#ec4899", "#a855f7", "flowers", "petals", "balloons-pop", "dots", "glass", "split-showcase", "SCRATCH_CARD", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("birthday"), "cartoon-world", "Pop Arcade", "Playful pop colours, polaroid scrapbook frames, 3D confetti shards, and countdown burst.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#fef9c3", "radial-gradient(circle at 80% 10%, #fde047 0%, #fef9c3 45%, #e0f2fe 100%)", "#f97316", "#06b6d4", "confetti", "confetti", "balloons-pop", "grid", "polaroid", "marquee", "COUNTDOWN_POP", "Fredoka", null),
                    theme(objectMapper, occMap.get("birthday"), "cinematic-premiere", "Cinematic Premiere", "Widescreen letterbox film frame, theatrical curtain reveal, and 3D spotlight fireworks.", "emotional", "CINEMATIC", true, 199, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#09090b", "radial-gradient(ellipse at top, #27272a 0%, #09090b 70%)", "#f59e0b", "#ef4444", "stars", "fireworks", "cinema-spotlight", "stripes", "cinema-letterbox", "storybook", "CURTAIN", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("birthday"), "galaxy-cosmos", "Galaxy Cosmos", "3D spiraling nebula vortex with luminous neon cyber border and interactive candle wish.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#070b1e", "radial-gradient(circle at 70% 30%, #312e81 0%, #070b1e 65%, #020617 100%)", "#818cf8", "#38bdf8", "stars", "galaxy", "constellation-orb", "grid", "neon-cyber", "centered", "CANDLES", "Space Grotesk", null),
                    theme(objectMapper, occMap.get("birthday"), "magical-aurora", "Magical Aurora", "Emerald & violet 3D aurora ribbons with floating sparkles and candle blowing ritual.", "special", "CLASSIC", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#051923", "linear-gradient(160deg, #051923 0%, #064e3b 45%, #1e1b4b 100%)", "#2dd4bf", "#a78bfa", "sparkles", "aurora", "cake-sparkle", "waves", "glass", "split-showcase", "CANDLES", "Plus Jakarta Sans", null),

                    // ANNIVERSARY (3)
                    theme(objectMapper, occMap.get("anniversary"), "eternal-amber", "Eternal Amber", "Warm candlelight tones, 3D orbital golden rings, and editorial chapter storybook.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#1c120c", "radial-gradient(circle at 30% 25%, #451a03 0%, #1c120c 65%)", "#f59e0b", "#fb7185", "golddust", "rings", "golden-rings", "bokeh", "editorial", "storybook", "WAX_SEAL", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("anniversary"), "crimson-velvet", "Crimson Velvet", "Deep burgundy silk curtains, 3D floating hearts, and royal filigree keepsake card.", "special", "INTERACTIVE", true, 199, trackByTag.getOrDefault("love", defaultTrack),
                            "#2a0813", "radial-gradient(circle at 50% 0%, #701a32 0%, #2a0813 60%, #140308 100%)", "#fb7185", "#fcd34d", "hearts", "hearts", "velvet-drape", "waves", "royal-frame", "centered", "CURTAIN", "Playfair Display", null),
                    theme(objectMapper, occMap.get("anniversary"), "starlight-vows", "Starlight Vows", "Ivory parchment stationery with star constellation backdrop and wax-sealed letter.", "smile", "CLASSIC", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#faf8f5", "linear-gradient(145deg, #faf8f5 0%, #fef3c7 55%, #f5f3ff 100%)", "#b45309", "#db2777", "sparkles", "constellation", "golden-rings", "dots", "parchment", "split-showcase", "ENVELOPE", "Playfair Display", null),

                    // WEDDING (3)
                    theme(objectMapper, occMap.get("wedding"), "imperial-ivory", "Imperial Ivory", "Royal palace mandap arches, mandala geometry, 3D rings, and golden wax-seal opening.", "special", "INTERACTIVE", true, 199, trackByTag.getOrDefault("wedding", defaultTrack),
                            "#fdfbf7", "radial-gradient(circle at 50% 15%, #fef3c7 0%, #fdfbf7 60%, #f5efe6 100%)", "#ca8a04", "#92400e", "flowers", "rings", "mandap-arch", "mandala", "royal-frame", "centered", "WAX_SEAL", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("wedding"), "mandap-bloom", "Mandap Bloom", "Marigold & jasmine petals with crimson-gold royal frame and multi-chapter couple story.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("wedding", defaultTrack),
                            "#3b0712", "radial-gradient(circle at 50% 20%, #7f1d1d 0%, #3b0712 65%, #1c0408 100%)", "#facc15", "#fb923c", "flowers", "petals", "floral-garland", "mandala", "royal-frame", "storybook", "CURTAIN", "Playfair Display", null),
                    theme(objectMapper, occMap.get("wedding"), "emerald-nikah", "Emerald Nikah & Garden", "Regal emerald arabesque archways, ascending golden lanterns, and split editorial vows.", "emotional", "CINEMATIC", true, 499, trackByTag.getOrDefault("wedding", defaultTrack),
                            "#052e2b", "linear-gradient(155deg, #052e2b 0%, #064e3b 50%, #111827 100%)", "#34d399", "#fbbf24", "golddust", "lanterns", "arabesque-arch", "mandala", "editorial", "split-showcase", "ENVELOPE", "Cormorant Garamond", null),

                    // FRIENDSHIP (3)
                    theme(objectMapper, occMap.get("friendship"), "polaroid-roadtrip", "Polaroid Roadtrip", "Tactile Polaroid memory deck, upbeat confetti, and interactive scratch-card surprise.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#0f172a", "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0c4a6e 100%)", "#38bdf8", "#facc15", "confetti", "confetti", "polaroid-collage", "dots", "polaroid", "storybook", "SCRATCH_CARD", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("friendship"), "golden-hour-crew", "Golden Hour Crew", "Sun-drenched amber aurora gradients celebrating years of unforgettable memories.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#431407", "radial-gradient(circle at 80% 20%, #c2410c 0%, #431407 60%, #1c0a04 100%)", "#fb923c", "#fde047", "sparkles", "aurora", "polaroid-collage", "bokeh", "glass", "split-showcase", "GIFT_BOX", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("friendship"), "neon-arcade-squad", "Neon Arcade Squad", "Electric cyber grid, retro cassette vibes, 3D star constellation, and countdown pop.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#09051a", "linear-gradient(145deg, #09051a 0%, #3b0764 50%, #0f172a 100%)", "#22d3ee", "#f472b6", "stars", "constellation", "cassette-retro", "grid", "neon-cyber", "marquee", "COUNTDOWN_POP", "Space Grotesk", null),

                    // LOVE (3)
                    theme(objectMapper, occMap.get("love"), "midnight-roses", "Midnight Roses", "Deep rose velvet, 3D floating crystal hearts, and romantic heart-lock reveal.", "emotional", "INTERACTIVE", true, 199, trackByTag.getOrDefault("love", defaultTrack),
                            "#1a0510", "radial-gradient(circle at 50% 25%, #881337 0%, #1a0510 65%, #090206 100%)", "#f43f5e", "#fbbf24", "hearts", "hearts", "rose-silhouette", "bokeh", "royal-frame", "centered", "HEART_LOCK", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("love"), "paris-twilight", "Paris Twilight", "Widescreen twilight cinema frame, glowing bokeh lights, and whispered love letter.", "special", "CINEMATIC", true, 499, trackByTag.getOrDefault("love", defaultTrack),
                            "#1e1b4b", "linear-gradient(160deg, #1e1b4b 0%, #581c87 50%, #31102f 100%)", "#e879f9", "#fb7185", "hearts", "petals", "eiffel-bokeh", "bokeh", "cinema-letterbox", "storybook", "ENVELOPE", "Playfair Display", null),
                    theme(objectMapper, occMap.get("love"), "blush-sonnet", "Blush Sonnet", "Sunlit parchment love sonnet framed with delicate roses and a crimson wax seal.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#fff5f7", "linear-gradient(140deg, #fff5f7 0%, #ffe4e6 50%, #fef2f2 100%)", "#e11d48", "#f59e0b", "flowers", "hearts", "rose-silhouette", "waves", "parchment", "split-showcase", "WAX_SEAL", "Cormorant Garamond", null),

                    // GRADUATION (3)
                    theme(objectMapper, occMap.get("graduation"), "emerald-laurel", "Emerald Laurel", "Distinguished emerald & gold laurel crest celebrating academic triumph.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#022c22", "radial-gradient(circle at 25% 20%, #065f46 0%, #022c22 65%, #01140f 100%)", "#34d399", "#fbbf24", "confetti", "confetti", "laurel-crest", "stripes", "royal-frame", "centered", "CURTAIN", "Space Grotesk", null),
                    theme(objectMapper, occMap.get("graduation"), "future-horizon", "Future Horizon", "Bold kinetic marquee typography, cyber neon framing, and 3D fireworks launch.", "surprise", "CINEMATIC", true, 199, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#090d16", "radial-gradient(circle at 60% 15%, #1d4ed8 0%, #090d16 60%, #030712 100%)", "#60a5fa", "#a855f7", "fireworks", "fireworks", "grad-cap", "grid", "neon-cyber", "marquee", "COUNTDOWN_POP", "Space Grotesk", null),
                    theme(objectMapper, occMap.get("graduation"), "oxford-honors", "Honors Chronicle", "Classic ivory editorial layout with navy & gold crest and milestone timeline.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#f8f5ef", "linear-gradient(135deg, #f8f5ef 0%, #efe6d5 100%)", "#1e3a8a", "#b45309", "golddust", "constellation", "laurel-crest", "dots", "editorial", "storybook", "WAX_SEAL", "Playfair Display", null),

                    // DIWALI (3)
                    theme(objectMapper, occMap.get("diwali"), "diya-radiance", "Diya Radiance", "Warm saffron glow, glowing oil-lamp motifs, and interactive tap-to-light diya reveal.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#240a03", "radial-gradient(circle at 50% 20%, #9a3412 0%, #240a03 65%, #120401 100%)", "#f59e0b", "#fb7185", "diyas", "lanterns", "diya-lamps", "mandala", "royal-frame", "centered", "DIYA_LIGHT", "Playfair Display", null),
                    theme(objectMapper, occMap.get("diwali"), "royal-rangoli", "Royal Rangoli", "Deep indigo sky with concentric rangoli mandala pattern and 3D festive fireworks.", "special", "CINEMATIC", true, 199, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#170f2e", "radial-gradient(circle at 50% 50%, #4c1d95 0%, #170f2e 65%, #0b0618 100%)", "#fbbf24", "#ec4899", "fireworks", "fireworks", "rangoli-mandala", "mandala", "glass", "split-showcase", "DIYA_LIGHT", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("diwali"), "saffron-lanterns", "Saffron Sky Lanterns", "Ascending glowing sky lanterns over dusk crimson skies with storybook blessings.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#1f0d1b", "linear-gradient(170deg, #1f0d1b 0%, #7c2d12 55%, #450a0a 100%)", "#fdba74", "#fde047", "sparkles", "lanterns", "diya-lamps", "bokeh", "cinema-letterbox", "storybook", "DIYA_LIGHT", "Cormorant Garamond", null),

                    // PONGAL (3)
                    theme(objectMapper, occMap.get("pongal"), "kolam-sunrise", "Kolam Sunrise", "Authentic Tamil kolam filigree borders, sunlit harvest gold, and interactive lamp ritual.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("pongal", defaultTrack),
                            "#422006", "radial-gradient(circle at 50% 15%, #ca8a04 0%, #713f12 45%, #422006 100%)", "#facc15", "#fb923c", "flowers", "petals", "tamil-kolam", "kolam", "royal-frame", "centered", "DIYA_LIGHT", "Noto Sans Tamil", null),
                    theme(objectMapper, occMap.get("pongal"), "kaveri-harvest", "Kaveri Harvest", "Banana-leaf emerald and terracotta parchment celebrating Tamil harvest abundance.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("pongal", defaultTrack),
                            "#14331d", "linear-gradient(155deg, #14331d 0%, #166534 50%, #422006 100%)", "#fde047", "#4ade80", "golddust", "aurora", "sugarcane-sun", "kolam", "parchment", "split-showcase", "GIFT_BOX", "Noto Sans Tamil", null),
                    theme(objectMapper, occMap.get("pongal"), "madurai-folk", "Madurai Temple Gold", "Bright sunlit marigold editorial design with traditional temple kolam and festive confetti.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("pongal", defaultTrack),
                            "#fff7ed", "linear-gradient(140deg, #fff7ed 0%, #ffedd5 50%, #fef3c7 100%)", "#c2410c", "#eab308", "flowers", "confetti", "tamil-kolam", "kolam", "editorial", "marquee", "DIYA_LIGHT", "Noto Sans Tamil", null),

                    // CHRISTMAS (8 — 4 classic + 4 bespoke fine-art showcase editions)
                    theme(objectMapper, occMap.get("christmas"), "snowfall-chalet", "Snowfall Chalet", "Glowing pine trees with blinking multicolor lights, real snowfall crystals, and candle room light-up.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#071f17", "radial-gradient(circle at 50% 10%, #065f46 0%, #071f17 60%, #030e0a 100%)", "#f87171", "#34d399", "snow", "christmas-tree", "pine-ornaments", "bokeh", "royal-frame", "centered", "CANDLE_LIGHT_UP", "Playfair Display", null),
                    theme(objectMapper, occMap.get("christmas"), "santa-sleigh-night", "Santa's Midnight Sleigh", "Moonlit flying Santa Claus & reindeer sleigh casting stardust with multi-depth winter snow.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#081024", "radial-gradient(circle at 50% 15%, #1e3a8a 0%, #0b1630 58%, #040814 100%)", "#fde047", "#ef4444", "snow", "santa-sleigh", "holiday-wreath", "bokeh", "glass", "centered", "CANDLE_LIGHT_UP", "Playfair Display", null),
                    theme(objectMapper, occMap.get("christmas"), "nordic-aurora", "Nordic Ice Aurora", "Arctic teal northern lights curtains, frosted glass panel, and interactive frost-melt reveal.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#061826", "linear-gradient(160deg, #061826 0%, #0f766e 50%, #1e293b 100%)", "#7dd3fc", "#a7f3d0", "snow", "aurora", "holiday-wreath", "dots", "glass", "split-showcase", "FROST_MELT", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("christmas"), "velvet-carol", "Velvet Hearth & Carol", "Warm crimson hearth glow, velvet spotlight curtain reveal, and storybook memories.", "emotional", "CINEMATIC", true, 199, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#3b080e", "radial-gradient(circle at 50% 25%, #991b1b 0%, #3b080e 65%, #190305 100%)", "#fcd34d", "#f87171", "sparkles", "lanterns", "holiday-wreath", "stripes", "cinema-letterbox", "storybook", "CURTAIN_SPOTLIGHT", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("christmas"), "winter-botanical-engraving", "Winter Botanical Engraving", "Ivory cream stationery framed by indigo-blue holly leaves, pine sprigs, mistletoe berries, and antique gold calligraphy.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#faf7f2", "radial-gradient(circle at 50% 45%, #ffffff 0%, #faf7f2 65%, #eef2f6 100%)", "#b08a4a", "#2b4c7e", "snow", "snowfall", "winter-botanical", "none", "parchment", "centered", "WAX_ENVELOPE_GLOW", "Cormorant Garamond", "none"),
                    theme(objectMapper, occMap.get("christmas"), "sapphire-bauble-shimmer", "Sapphire Bauble Shimmer", "Royal cobalt sapphire snow sky with suspended glossy silver-blue glass ornaments, bows, and starlight sparkles.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#092770", "radial-gradient(circle at 50% 18%, #2563eb 0%, #0a2d82 55%, #04133d 100%)", "#93c5fd", "#e0f2fe", "snow", "snowfall", "sapphire-baubles", "dots", "glass", "centered", "BULB_GLOW", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("christmas"), "midnight-glitter-snowflake", "Midnight Glitter Snowflake", "Deep matte midnight navy canvas bursting with an oversized gold-foil snowflake and drifting golden dust bokeh.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#141b2b", "radial-gradient(circle at 22% 50%, #27324b 0%, #141b2b 58%, #0b0f19 100%)", "#eab308", "#fde047", "golddust", "bokeh-orbs", "glitter-snowflake", "none", "editorial", "centered", "CONSTELLATION_CONNECT", "Cormorant Garamond", "fireworks"),
                    theme(objectMapper, occMap.get("christmas"), "watercolor-frost-pine", "Watercolor Frost Pine", "Soft frosty aqua watercolor sky framing a berry-crimson pine tree topped with a radiant star and snow swirls.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("christmas", defaultTrack),
                            "#cde8ee", "linear-gradient(180deg, #8ec7d4 0%, #cde8ee 55%, #f4fafb 100%)", "#be123c", "#0f766e", "snow", "snowfall", "watercolor-pine", "none", "glass", "centered", "FROST_MELT", "Playfair Display", "none"),

                    // NEW YEAR (3)
                    theme(objectMapper, occMap.get("new-year"), "midnight-spark", "Midnight Spark", "Champagne gold 3D fireworks, bold countdown marquee, and celebratory burst trigger.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("new-year", defaultTrack),
                            "#09090b", "radial-gradient(circle at 50% 15%, #3f3f46 0%, #09090b 65%)", "#eab308", "#38bdf8", "fireworks", "fireworks", "midnight-clock", "bokeh", "glass", "marquee", "COUNTDOWN_POP", "Space Grotesk", null),
                    theme(objectMapper, occMap.get("new-year"), "champagne-gala", "Champagne Gala", "Art-deco gold royal frame, tumbling champagne confetti, and grand stage curtain.", "special", "CINEMATIC", true, 199, trackByTag.getOrDefault("new-year", defaultTrack),
                            "#1c1917", "linear-gradient(145deg, #1c1917 0%, #44403c 40%, #09090b 100%)", "#fde68a", "#f59e0b", "golddust", "confetti", "champagne-rays", "stripes", "royal-frame", "centered", "CURTAIN", "Playfair Display", null),
                    theme(objectMapper, occMap.get("new-year"), "cyber-2027", "Cyber Horizon", "Synthwave neon border, spiraling 3D galaxy vortex, and split-screen resolution toast.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("new-year", defaultTrack),
                            "#050214", "linear-gradient(135deg, #050214 0%, #311042 45%, #082f49 100%)", "#22d3ee", "#f43f5e", "stars", "galaxy", "midnight-clock", "grid", "neon-cyber", "split-showcase", "COUNTDOWN_POP", "Space Grotesk", null),

                    // FAMILY (3)
                    theme(objectMapper, occMap.get("family"), "hearth-and-home", "Hearth & Home", "Warm hearth amber tones, textured parchment stationery, and multi-chapter family tribute.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#292018", "radial-gradient(circle at 30% 25%, #78350f 0%, #292018 65%)", "#f59e0b", "#fdba74", "sparkles", "lanterns", "heritage-frame", "dots", "parchment", "storybook", "ENVELOPE", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("family"), "heritage-album", "Heritage Album", "Warm sunlight parchment with Polaroid photo frames and drifting botanical leaves.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#fefaf1", "linear-gradient(145deg, #fefaf1 0%, #fde68a 40%, #fed7aa 100%)", "#9a3412", "#15803d", "leaves", "petals", "heritage-frame", "waves", "polaroid", "split-showcase", "GIFT_BOX", "Playfair Display", null),
                    theme(objectMapper, occMap.get("family"), "sunday-sunbeam", "Sunday Sunbeam", "Calm slate and morning gold aurora designed for warm parent & elder appreciation.", "special", "CLASSIC", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#1e293b", "linear-gradient(155deg, #1e293b 0%, #334155 50%, #475569 100%)", "#fbbf24", "#6ee7b7", "particles", "aurora", "botanical-leaves", "bokeh", "glass", "centered", "SCRATCH_CARD", "Plus Jakarta Sans", null),

                    // THANK YOU (3)
                    theme(objectMapper, occMap.get("thank-you"), "botanical-grace", "Botanical Grace", "Sage foliage motifs, serene 3D drifting petals, and editorial gratitude layout.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#0d211b", "radial-gradient(circle at 75% 20%, #065f46 0%, #0d211b 65%)", "#6ee7b7", "#fde68a", "leaves", "petals", "botanical-leaves", "waves", "editorial", "split-showcase", "WAX_SEAL", "Playfair Display", null),
                    theme(objectMapper, occMap.get("thank-you"), "golden-origami", "Golden Origami", "Warm ivory parchment with delicate origami crane art and 3D star constellation.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#fafaf9", "linear-gradient(135deg, #fafaf9 0%, #fef3c7 60%, #e0e7ff 100%)", "#d97706", "#6366f1", "golddust", "constellation", "origami-crane", "dots", "parchment", "centered", "ENVELOPE", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("thank-you"), "skyline-gratitude", "Pastel Serenity", "Soft indigo-teal aurora with floating luminous bubbles and storybook thank-you notes.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#0f172a", "linear-gradient(145deg, #0f172a 0%, #1e1b4b 50%, #134e4a 100%)", "#a5b4fc", "#5eead4", "bubbles", "aurora", "origami-crane", "bokeh", "glass", "storybook", "GIFT_BOX", "Plus Jakarta Sans", null),

                    // CONGRATULATIONS (3)
                    theme(objectMapper, occMap.get("congratulations"), "champagne-confetti", "Champagne Confetti", "Metallic confetti bursts, bold celebratory marquee, and 3-2-1 pop trigger.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#18181b", "radial-gradient(circle at 50% 15%, #52525b 0%, #18181b 65%)", "#fbbf24", "#f472b6", "confetti", "confetti", "trophy-burst", "bokeh", "glass", "marquee", "COUNTDOWN_POP", "Space Grotesk", null),
                    theme(objectMapper, occMap.get("congratulations"), "golden-trophy-gala", "Golden Trophy Gala", "Prestigious gold royal frame with 3D fireworks spotlighting major achievements.", "special", "CINEMATIC", true, 199, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#1a1004", "radial-gradient(circle at 50% 20%, #92400e 0%, #1a1004 65%)", "#fde047", "#fb923c", "fireworks", "fireworks", "trophy-burst", "stripes", "royal-frame", "centered", "CURTAIN", "Playfair Display", null),
                    theme(objectMapper, occMap.get("congratulations"), "electric-milestone", "Electric Milestone", "High-energy cyan neon frame with 3D orbital rings and interactive scratch reveal.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#04121f", "linear-gradient(135deg, #04121f 0%, #0c4a6e 50%, #312e81 100%)", "#38bdf8", "#34d399", "stars", "rings", "ribbon-banner", "grid", "neon-cyber", "split-showcase", "SCRATCH_CARD", "Space Grotesk", null),

                    // BABY SHOWER (3)
                    theme(objectMapper, occMap.get("baby-shower"), "cloud-nine-cradle", "Cloud Nine Cradle", "Soft pastel sky & blush gradients with floating bubbles and playful storybook charm.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("baby-shower", defaultTrack),
                            "#eff6ff", "linear-gradient(155deg, #eff6ff 0%, #fce7f3 50%, #fef9c3 100%)", "#3b82f6", "#ec4899", "bubbles", "snowfall", "cloud-cradle", "dots", "glass", "centered", "GIFT_BOX", "Fredoka", null),
                    theme(objectMapper, occMap.get("baby-shower"), "little-starlight", "Little Starlight", "Dreamy midnight-blue nursery sky with twinkling star constellation and scratch reveal.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("baby-shower", defaultTrack),
                            "#0b132b", "radial-gradient(circle at 50% 25%, #1c2541 0%, #0b132b 70%)", "#fde047", "#93c5fd", "stars", "constellation", "cloud-cradle", "bokeh", "royal-frame", "storybook", "SCRATCH_CARD", "Plus Jakarta Sans", null),
                    theme(objectMapper, occMap.get("baby-shower"), "meadow-pastel", "Meadow Blossom", "Botanical sage & buttercream parchment with festive bunting flags and wax envelope.", "special", "CLASSIC", false, 0, trackByTag.getOrDefault("baby-shower", defaultTrack),
                            "#f0fdf4", "linear-gradient(135deg, #f0fdf4 0%, #fefce8 60%, #ffe4e6 100%)", "#16a34a", "#f59e0b", "flowers", "petals", "bunting-flags", "waves", "parchment", "split-showcase", "ENVELOPE", "Cormorant Garamond", null),

                    // HOUSEWARMING (3)
                    theme(objectMapper, occMap.get("housewarming"), "golden-threshold", "Golden Threshold", "Warm brass key & marigold accents with ascending lanterns and auspicious diya lighting.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#271508", "radial-gradient(circle at 40% 20%, #78350f 0%, #271508 65%)", "#fbbf24", "#34d399", "flowers", "lanterns", "key-hearth", "mandala", "royal-frame", "centered", "DIYA_LIGHT", "Playfair Display", null),
                    theme(objectMapper, occMap.get("housewarming"), "terracotta-courtyard", "Terracotta Courtyard", "Sunlit terracotta & traditional welcome kolam framing a warm new-home blessing.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("pongal", defaultTrack),
                            "#fff7ed", "linear-gradient(145deg, #fff7ed 0%, #fed7aa 55%, #fef3c7 100%)", "#c2410c", "#15803d", "flowers", "petals", "tamil-kolam", "kolam", "parchment", "split-showcase", "GIFT_BOX", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("housewarming"), "modern-loft-glow", "Modern Loft Glow", "Sleek architectural slate & teal aurora with editorial layout and wax seal welcome.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#0f172a", "linear-gradient(155deg, #0f172a 0%, #134e4a 55%, #1e293b 100%)", "#2dd4bf", "#f59e0b", "sparkles", "aurora", "key-hearth", "grid", "editorial", "storybook", "WAX_SEAL", "Space Grotesk", null),

                    // EID (3)
                    theme(objectMapper, occMap.get("eid"), "crescent-noor", "Crescent Noor", "Deep emerald & gold crescent moon motif, ascending lanterns, and glowing lamp reveal.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("eid", defaultTrack),
                            "#022c22", "radial-gradient(circle at 50% 15%, #065f46 0%, #022c22 65%, #01130e 100%)", "#fbbf24", "#34d399", "stars", "lanterns", "moon-crescent", "mandala", "royal-frame", "centered", "DIYA_LIGHT", "Playfair Display", null),
                    theme(objectMapper, occMap.get("eid"), "royal-zardozi", "Royal Zardozi", "Midnight sapphire & gilded arabesque archways with starlight constellation and wax seal.", "emotional", "CINEMATIC", true, 199, trackByTag.getOrDefault("eid", defaultTrack),
                            "#0c1445", "radial-gradient(circle at 50% 25%, #1e3a8a 0%, #0c1445 65%, #060921 100%)", "#fcd34d", "#38bdf8", "golddust", "constellation", "arabesque-arch", "mandala", "editorial", "split-showcase", "WAX_SEAL", "Cormorant Garamond", null),
                    theme(objectMapper, occMap.get("eid"), "jasmine-dusk", "Jasmine Dusk", "Soft plum & rose dusk gradients with falling jasmine petals and storybook blessings.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("eid", defaultTrack),
                            "#2d0c24", "linear-gradient(155deg, #2d0c24 0%, #581c87 50%, #701a75 100%)", "#f9a8d4", "#fde047", "flowers", "petals", "moon-crescent", "bokeh", "glass", "storybook", "ENVELOPE", "Playfair Display", null),

                    // MOTHER'S & FATHER'S DAY (3)
                    theme(objectMapper, occMap.get("mothers-fathers-day"), "velvet-parent-tribute", "Velvet Heritage Tribute", "Warm storybook chapters and heirloom parchment dedicated to parents and elders.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#241712", "radial-gradient(circle at 30% 25%, #7c2d12 0%, #241712 65%)", "#fbbf24", "#fda4af", "sparkles", "lanterns", "heritage-frame", "dots", "parchment", "storybook", "ENVELOPE", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("mothers-fathers-day"), "sunlit-botanical-love", "Sunlit Botanical Love", "Cream & sage watercolor foliage with calm floating petals and scratch-foil surprise.", "smile", "CLASSIC", false, 0, trackByTag.getOrDefault("get-well", defaultTrack),
                            "#f7fee7", "linear-gradient(145deg, #f7fee7 0%, #fef3c7 55%, #ffe4e6 100%)", "#15803d", "#e11d48", "leaves", "petals", "botanical-leaves", "waves", "editorial", "split-showcase", "SCRATCH_CARD", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("mothers-fathers-day"), "golden-hearth-crown", "Golden Hearth Crown", "Regal charcoal-plum backdrop with gilded crown frame honoring everyday heroes.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#180d1d", "radial-gradient(circle at 50% 15%, #581c87 0%, #180d1d 70%)", "#facc15", "#f472b6", "golddust", "aurora", "cake-sparkle", "bokeh", "royal-frame", "centered", "WAX_SEAL", "Plus Jakarta Sans", "floating-hearts"),

                    // RAKSHA BANDHAN & SIBLINGS (3)
                    theme(objectMapper, occMap.get("raksha-bandhan"), "royal-rakhi-silk", "Royal Rakhi & Shagun", "Saffron-gold silk rakhi medallion motif, swaying festival tassels, and gift reveal.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#320b15", "radial-gradient(circle at 50% 20%, #9f1239 0%, #320b15 65%, #160409 100%)", "#facc15", "#fb7185", "flowers", "petals", "rakhi-thread", "mandala", "royal-frame", "centered", "GIFT_BOX", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("raksha-bandhan"), "sibling-mixtape", "Sibling Mixtape Chaos", "Retro vinyl & Polaroid collage celebrating childhood pranks and lifelong backup.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#fef3c7", "linear-gradient(135deg, #fef3c7 0%, #bae6fd 55%, #fbcfe8 100%)", "#ea580c", "#0284c7", "confetti", "confetti", "vinyl-record", "grid", "polaroid", "marquee", "COUNTDOWN_POP", "Fredoka", "balloons"),
                    theme(objectMapper, occMap.get("raksha-bandhan"), "saffron-bond-letter", "Saffron Bond Keepsake", "Warm marigold parchment storybook sealed with a traditional royal monogram.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#fffbeb", "linear-gradient(145deg, #fffbeb 0%, #fed7aa 60%, #fef2f2 100%)", "#b45309", "#dc2626", "golddust", "lanterns", "rakhi-thread", "dots", "parchment", "storybook", "WAX_SEAL", "Plus Jakarta Sans", "swaying-decor"),

                    // ONAM & VISHU (3)
                    theme(objectMapper, occMap.get("onam"), "pookalam-kasavu-gold", "Pookalam & Kasavu Gold", "Ivory & gold Kerala kasavu border with concentric Pookalam floral pattern and nilavilakku lamps.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("onam", defaultTrack),
                            "#fffdf5", "radial-gradient(circle at 50% 15%, #fef3c7 0%, #fffdf5 60%, #ecfccb 100%)", "#ca8a04", "#15803d", "flowers", "petals", "pookalam-kasavu", "kolam", "royal-frame", "centered", "DIYA_LIGHT", "Noto Sans Malayalam", "swaying-decor"),
                    theme(objectMapper, occMap.get("onam"), "malabar-backwaters", "Malabar Backwaters Dawn", "Lush palm-emerald and golden dawn waves celebrating Kerala harvest harmony.", "smile", "CLASSIC", false, 0, trackByTag.getOrDefault("onam", defaultTrack),
                            "#042f2e", "linear-gradient(155deg, #042f2e 0%, #065f46 50%, #713f12 100%)", "#fde047", "#34d399", "golddust", "aurora", "sugarcane-sun", "waves", "editorial", "split-showcase", "GIFT_BOX", "Noto Sans Malayalam", "swaying-decor"),
                    theme(objectMapper, occMap.get("onam"), "thiruvonam-feast", "Thiruvonam Festive Bloom", "Vibrant marigold garlands and warm parchment storybook celebrating Onam abundance.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("onam", defaultTrack),
                            "#3b1706", "radial-gradient(circle at 50% 25%, #9a3412 0%, #3b1706 70%)", "#facc15", "#4ade80", "flowers", "confetti", "floral-garland", "mandala", "parchment", "storybook", "CURTAIN", "Noto Sans Malayalam", "swaying-decor"),

                    // HOLI (3 — upgraded with realistic Holi gulal powder clouds)
                    theme(objectMapper, occMap.get("holi"), "holi-color-burst", "Holi Color Burst", "Realistic billowing pink, marigold & cyan gulal clouds over crisp white with vibrant marquee energy.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("holi", defaultTrack),
                            "#ffffff", "radial-gradient(circle at 20% 20%, #fce7f3 0%, #fef9c3 40%, #e0f2fe 80%, #ffffff 100%)", "#db2777", "#06b6d4", "colorsplash", "holi-gulal", "holi-splash", "dots", "glass", "marquee", "FIREWORK_IGNITE", "Space Grotesk", "color-splash"),
                    theme(objectMapper, occMap.get("holi"), "gulal-neon-bash", "Gulal Neon Bash", "Midnight canvas illuminated by billowing magenta, saffron & cyan gulal powder clouds.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("holi", defaultTrack),
                            "#0c051a", "linear-gradient(135deg, #0c051a 0%, #4a044e 45%, #083344 100%)", "#f43f5e", "#22d3ee", "colorsplash", "holi-gulal", "holi-splash", "grid", "neon-cyber", "centered", "FIREWORK_IGNITE", "Fredoka", "color-splash"),
                    theme(objectMapper, occMap.get("holi"), "vrindavan-pastel", "Pastel Spring Gulal", "Soft sunlit Polaroids framed by billowing spring color clouds and warm frost reveal.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("holi", defaultTrack),
                            "#fff7ed", "linear-gradient(140deg, #fff7ed 0%, #fdf2f8 50%, #ecfeff 100%)", "#ec4899", "#f59e0b", "flowers", "holi-gulal", "floral-garland", "bokeh", "polaroid", "split-showcase", "FROST_MELT", "Plus Jakarta Sans", "color-splash"),

                    // GET WELL SOON (3)
                    theme(objectMapper, occMap.get("get-well"), "sunlit-botanical-calm", "Sunlit Botanical Calm", "Gentle sage parchment, warm tea sprig artwork, and soothing calm motion.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("get-well", defaultTrack),
                            "#f0fdf4", "linear-gradient(145deg, #f0fdf4 0%, #fefce8 60%, #fffbeb 100%)", "#15803d", "#d97706", "leaves", "petals", "sunlit-tea", "waves", "parchment", "centered", "SCRATCH_CARD", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("get-well"), "morning-tea-comfort", "Morning Tea & Sunshine", "Soft sky-teal glass card with uplifting bubbles and comforting warm wishes.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("get-well", defaultTrack),
                            "#0f2428", "linear-gradient(155deg, #0f2428 0%, #115e59 55%, #1e293b 100%)", "#5eead4", "#fde047", "bubbles", "aurora", "sunlit-tea", "dots", "glass", "split-showcase", "ENVELOPE", "Plus Jakarta Sans", "balloons"),
                    theme(objectMapper, occMap.get("get-well"), "raincloud-rainbow", "After The Rain", "Refreshing 3D raindrops clearing into amber warmth with gentle storybook encouragement.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("miss-you", defaultTrack),
                            "#0c192c", "radial-gradient(circle at 75% 20%, #0369a1 0%, #0c192c 65%)", "#38bdf8", "#fbbf24", "raindrops", "rain", "monsoon-rain", "bokeh", "editorial", "storybook", "GIFT_BOX", "Playfair Display", "swaying-decor"),

                    // FAREWELL & RETIREMENT (3)
                    theme(objectMapper, occMap.get("farewell-retirement"), "golden-quill-legacy", "Golden Quill Legacy", "Distinguished slate & gold-leaf editorial chronicle honoring years of impact.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#0f172a", "radial-gradient(circle at 25% 20%, #334155 0%, #0f172a 70%)", "#fbbf24", "#34d399", "golddust", "constellation", "golden-quill", "stripes", "editorial", "storybook", "WAX_SEAL", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("farewell-retirement"), "vinyl-memories-tour", "Vinyl Memories Tour", "Nostalgic vinyl record artwork, Polaroid collage, and confetti farewell tour.", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#18181b", "linear-gradient(145deg, #18181b 0%, #3f3f46 55%, #27272a 100%)", "#f97316", "#facc15", "confetti", "confetti", "vinyl-record", "dots", "polaroid", "split-showcase", "SCRATCH_CARD", "Space Grotesk", "balloons"),
                    theme(objectMapper, occMap.get("farewell-retirement"), "horizon-bon-voyage", "Bon Voyage Horizon", "Widescreen cinema letterbox frame with twilight bokeh and celebratory fireworks.", "special", "CINEMATIC", true, 199, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#17112b", "linear-gradient(165deg, #17112b 0%, #312e81 55%, #1e1b4b 100%)", "#c084fc", "#fbbf24", "fireworks", "fireworks", "eiffel-bokeh", "bokeh", "cinema-letterbox", "centered", "CURTAIN", "Playfair Display", "fireworks"),

                    // MISS YOU & LONG DISTANCE (3)
                    theme(objectMapper, occMap.get("miss-you"), "celestial-twin-stars", "Celestial Twin-Stars", "Deep midnight indigo with 3D connected star constellations, orbital rings, and wax seal.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("miss-you", defaultTrack),
                            "#070b24", "radial-gradient(circle at 50% 20%, #1e1b4b 0%, #070b24 70%)", "#93c5fd", "#f472b6", "stars", "constellation", "twin-stars", "bokeh", "royal-frame", "centered", "WAX_SEAL", "Cormorant Garamond", "floating-hearts"),
                    theme(objectMapper, occMap.get("miss-you"), "monsoon-chai-rain", "Monsoon Chai & Rain", "Moody emerald-slate backdrop with 3D falling raindrops and cozy parchment letters.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("miss-you", defaultTrack),
                            "#0b1d21", "linear-gradient(160deg, #0b1d21 0%, #164e63 50%, #0f172a 100%)", "#38bdf8", "#fbbf24", "raindrops", "rain", "monsoon-rain", "waves", "parchment", "storybook", "ENVELOPE", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("miss-you"), "midnight-cassette-echo", "Midnight Mixtape Echo", "Neon cyber frame with vinyl soundtrack motifs and glowing romantic heart-lock.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#0d051a", "linear-gradient(135deg, #0d051a 0%, #3b0764 55%, #09090b 100%)", "#e879f9", "#38bdf8", "hearts", "hearts", "vinyl-record", "grid", "neon-cyber", "split-showcase", "HEART_LOCK", "Space Grotesk", "floating-hearts"),

                    // TEACHERS' & MENTOR DAY (3)
                    theme(objectMapper, occMap.get("teachers-day"), "chalkboard-quill", "Golden Quill & Chalkboard", "Deep forest-slate editorial chalkboard with gold-leaf quill and wax monogram seal.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#09221a", "radial-gradient(circle at 30% 25%, #064e3b 0%, #09221a 70%)", "#fde047", "#34d399", "golddust", "constellation", "golden-quill", "stripes", "editorial", "centered", "WAX_SEAL", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("teachers-day"), "laurel-wisdom-scroll", "Laurel & Wisdom Scroll", "Ivory parchment tribute with classical laurel crest and multi-chapter thank you notes.", "emotional", "CLASSIC", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#faf7f0", "linear-gradient(140deg, #faf7f0 0%, #fef3c7 65%, #e2e8f0 100%)", "#92400e", "#1e3a8a", "sparkles", "aurora", "laurel-crest", "dots", "parchment", "storybook", "ENVELOPE", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("teachers-day"), "bright-spark-mentor", "Bright Spark Mentor", "Luminous cosmic indigo glass design celebrating mentors who spark brilliant ideas.", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#090d24", "radial-gradient(circle at 70% 20%, #3730a3 0%, #090d24 68%)", "#60a5fa", "#fbbf24", "fireworks", "fireworks", "constellation-orb", "grid", "glass", "split-showcase", "BULB_GLOW", "Space Grotesk", "fireworks"),

                    // SPECIAL SIGNATURE EDITIONS (1 brand-new standout theme for every remaining occasion!)
                    theme(objectMapper, occMap.get("birthday"), "candlelight-wish-special", "Candlelight Wish Edition", "Start in a cozy dark room, light 5 glowing candles one by one until golden light fills the page, then blow to reveal!", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("birthday", defaultTrack),
                            "#140b06", "radial-gradient(circle at 50% 45%, #7c2d12 0%, #1c0f08 60%, #090504 100%)", "#fbbf24", "#fb7185", "golddust", "bokeh-orbs", "champagne-rays", "bokeh", "royal-frame", "centered", "CANDLE_LIGHT_UP", "Playfair Display", "balloons"),
                    theme(objectMapper, occMap.get("anniversary"), "golden-horizon-sunrise", "Golden Horizon Sunrise", "Slide the sun upward from midnight sky to golden dawn over intertwined anniversary rings.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#1f1120", "linear-gradient(180deg, #0f172a 0%, #4c1d4b 45%, #9a3412 100%)", "#fde047", "#fb7185", "sparkles", "petals", "golden-rings", "bokeh", "editorial", "centered", "SUNRISE_DAWN", "Cormorant Garamond", "floating-hearts"),
                    theme(objectMapper, occMap.get("wedding"), "royal-courtyard-mandap", "Royal Courtyard Mandap", "Full-bleed palace archway draped in golden garlands, warm sky lanterns, and glowing oil lamp illumination.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("wedding", defaultTrack),
                            "#2f0a12", "radial-gradient(circle at 50% 15%, #9f1239 0%, #2f0a12 65%, #120206 100%)", "#facc15", "#fdba74", "flowers", "lanterns", "mandap-arch", "mandala", "royal-frame", "centered", "DIYA_AURA", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("friendship"), "midnight-edison-hangout", "Midnight Edison Hangout", "Pull the swinging vintage brass light bulb chain 3 times to brighten the room and unveil squad memories!", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#0f172a", "radial-gradient(circle at 50% 28%, #334155 0%, #0f172a 65%, #020617 100%)", "#fde047", "#38bdf8", "sparkles", "bokeh-orbs", "polaroid-collage", "dots", "polaroid", "centered", "BULB_GLOW", "Plus Jakarta Sans", "balloons"),
                    theme(objectMapper, occMap.get("love"), "starlight-constellation-love", "Connect Our Stars", "Connect 5 glowing stars across the twilight sky to spark a nebula burst & romantic rose reveal.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("love", defaultTrack),
                            "#090b24", "radial-gradient(circle at 50% 35%, #581c87 0%, #090b24 68%)", "#f472b6", "#fde047", "hearts", "hearts", "rose-silhouette", "bokeh", "glass", "centered", "CONSTELLATION_CONNECT", "Cormorant Garamond", "floating-hearts"),
                    theme(objectMapper, occMap.get("graduation"), "sunrise-cap-toss", "Dawn of New Horizons", "Raise the morning sun above the horizon to reveal your laurel victory crest and aerial firecrackers.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#0a192f", "linear-gradient(175deg, #0a192f 0%, #1e3a8a 52%, #7c2d12 100%)", "#fbbf24", "#60a5fa", "fireworks", "fireworks", "laurel-crest", "stripes", "editorial", "centered", "SUNRISE_DAWN", "Space Grotesk", "fireworks"),
                    theme(objectMapper, occMap.get("diwali"), "grand-diya-courtyard", "Grand Diya Courtyard", "Full-bleed festive archway with 5 oil lamps that brighten the night page and launch realistic aerial firecrackers!", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#1a0602", "radial-gradient(circle at 50% 25%, #b45309 0%, #3b0d06 62%, #120301 100%)", "#fde047", "#fb7185", "fireworks", "fireworks", "diya-lamps", "mandala", "royal-frame", "centered", "DIYA_AURA", "Playfair Display", "fireworks"),
                    theme(objectMapper, occMap.get("pongal"), "thai-sunrise-harvest", "Thai Sunrise Harvest", "Interactive golden dawn over traditional Tamil kolam archways celebrating prosperity and harvest light.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("pongal", defaultTrack),
                            "#3b1d04", "linear-gradient(180deg, #7c2d12 0%, #ca8a04 52%, #fde68a 100%)", "#fef08a", "#ea580c", "flowers", "petals", "tamil-kolam", "kolam", "parchment", "centered", "SUNRISE_DAWN", "Noto Sans Tamil", "swaying-decor"),
                    theme(objectMapper, occMap.get("new-year"), "firecracker-sky-finale", "Firecracker Sky Finale", "Ignite 3 glowing aerial rocket fuses to flash the dark midnight sky before golden confetti bursts open!", "surprise", "INTERACTIVE", false, 0, trackByTag.getOrDefault("new-year", defaultTrack),
                            "#050510", "radial-gradient(circle at 50% 20%, #1e1b4b 0%, #050510 70%)", "#fde047", "#38bdf8", "fireworks", "fireworks", "champagne-rays", "none", "glass", "centered", "FIREWORK_IGNITE", "Space Grotesk", "fireworks"),
                    theme(objectMapper, occMap.get("family"), "warm-hearth-candles", "Warm Hearth Candles", "Cozy candlelit evening where lighting 5 wax tapers gradually fills your family keepsake with golden warmth.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#1f120b", "radial-gradient(circle at 50% 35%, #78350f 0%, #1f120b 68%)", "#fbbf24", "#fdba74", "golddust", "lanterns", "heritage-frame", "dots", "parchment", "centered", "CANDLE_LIGHT_UP", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("thank-you"), "botanical-gold-gratitude", "Botanical Gold Gratitude", "Crisp ivory stationery framed with corner florals, floating blossom petals, and an illuminated wax monogram seal.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#faf8f4", "linear-gradient(150deg, #faf8f4 0%, #ecfdf5 60%, #fef3c7 100%)", "#0f766e", "#b45309", "leaves", "petals", "botanical-leaves", "none", "parchment", "centered", "WAX_ENVELOPE_GLOW", "Playfair Display", "none"),
                    theme(objectMapper, occMap.get("congratulations"), "golden-spotlight-gala", "Golden Spotlight Gala", "Sweep a golden spotlight across deep crimson velvet curtains before revealing your grand trophy sunburst!", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#160c04", "radial-gradient(circle at 50% 15%, #92400e 0%, #160c04 68%)", "#fde047", "#f97316", "fireworks", "fireworks", "trophy-burst", "none", "royal-frame", "centered", "CURTAIN_SPOTLIGHT", "Playfair Display", "fireworks"),
                    theme(objectMapper, occMap.get("baby-shower"), "cloud-glow-lullaby", "Cloud Glow Lullaby", "Pastel sky clouds, soft drifting snow-bubbles, and a gentle frost-glass thaw unveiling baby wishes.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("baby-shower", defaultTrack),
                            "#eef6ff", "linear-gradient(180deg, #dbeafe 0%, #fce7f3 58%, #fef9c3 100%)", "#2563eb", "#ec4899", "bubbles", "snowfall", "cloud-cradle", "none", "glass", "centered", "FROST_MELT", "Fredoka", "none"),
                    theme(objectMapper, occMap.get("housewarming"), "lamp-lit-threshold", "Lamp-Lit Threshold", "Light 5 brass lamps in darkness to flood the new home welcome frame with warm saffron blessing light.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#211106", "radial-gradient(circle at 50% 25%, #9a3412 0%, #211106 68%)", "#fbbf24", "#34d399", "sparkles", "lanterns", "key-hearth", "mandala", "royal-frame", "centered", "DIYA_AURA", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("eid"), "moonlit-lantern-noor", "Moonlit Lantern Noor", "Glowing emerald sky framed by hanging brass lanterns, crescent moon, and rising golden embers.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("eid", defaultTrack),
                            "#02241c", "radial-gradient(circle at 50% 20%, #047857 0%, #02241c 66%)", "#fde047", "#34d399", "stars", "lanterns", "moon-crescent", "mandala", "royal-frame", "centered", "DIYA_AURA", "Cormorant Garamond", "swaying-decor"),
                    theme(objectMapper, occMap.get("mothers-fathers-day"), "candlelight-parents-tribute", "Candlelight Parents Tribute", "Graceful floral stationery illuminated by 5 warm candles honoring a lifetime of unconditional love.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("friendship", defaultTrack),
                            "#1c120d", "radial-gradient(circle at 50% 30%, #7c2d12 0%, #1c120d 70%)", "#fde68a", "#fda4af", "flowers", "petals", "botanical-leaves", "bokeh", "parchment", "centered", "CANDLE_LIGHT_UP", "Playfair Display", "floating-hearts"),
                    theme(objectMapper, occMap.get("raksha-bandhan"), "festive-rakhi-radiance", "Festive Rakhi Radiance", "Royal crimson archway with ornate rakhi medallion, floating golden embers, and progressive lamp reveal.", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("diwali", defaultTrack),
                            "#2b0812", "radial-gradient(circle at 50% 20%, #9f1239 0%, #2b0812 68%)", "#fde047", "#fb7185", "flowers", "lanterns", "rakhi-thread", "mandala", "royal-frame", "centered", "DIYA_AURA", "Playfair Display", "swaying-decor"),
                    theme(objectMapper, occMap.get("onam"), "kasavu-dawn-pookalam", "Kasavu Dawn Pookalam", "Golden interactive sunrise rising over Kerala kasavu ivory-and-gold floral mandalas.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("onam", defaultTrack),
                            "#fefcf3", "linear-gradient(170deg, #fefcf3 0%, #fef3c7 55%, #ecfccb 100%)", "#b45309", "#15803d", "flowers", "petals", "pookalam-kasavu", "kolam", "royal-frame", "centered", "SUNRISE_DAWN", "Noto Sans Malayalam", "swaying-decor"),
                    theme(objectMapper, occMap.get("holi"), "rainbow-gulal-premiere", "Rainbow Gulal Clouds", "Explosive billowing clouds of pink, cyan, purple & marigold gulal powder with sky rocket reveal!", "laugh", "INTERACTIVE", false, 0, trackByTag.getOrDefault("holi", defaultTrack),
                            "#110722", "radial-gradient(circle at 30% 30%, #701a75 0%, #110722 55%, #083344 100%)", "#f472b6", "#22d3ee", "colorsplash", "holi-gulal", "holi-splash", "none", "glass", "centered", "FIREWORK_IGNITE", "Fredoka", "color-splash"),
                    theme(objectMapper, occMap.get("get-well"), "morning-sunlight-calm", "Morning Sunlight Calm", "Gently drag the morning sun upward to warm botanical tea corners and drifting petals.", "smile", "INTERACTIVE", false, 0, trackByTag.getOrDefault("get-well", defaultTrack),
                            "#f0fdf4", "linear-gradient(160deg, #f0fdf4 0%, #fefce8 60%, #e0f2fe 100%)", "#0d9488", "#d97706", "leaves", "petals", "sunlit-tea", "none", "parchment", "centered", "SUNRISE_DAWN", "Cormorant Garamond", "none"),
                    theme(objectMapper, occMap.get("farewell-retirement"), "encore-spotlight-farewell", "Encore Spotlight Farewell", "A golden theater spotlight traces velvet curtains before unveiling a radiant celebration of legacy.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#111827", "radial-gradient(circle at 50% 25%, #374151 0%, #111827 68%)", "#fbbf24", "#38bdf8", "golddust", "fireworks", "champagne-rays", "none", "cinema-letterbox", "centered", "CURTAIN_SPOTLIGHT", "Playfair Display", "fireworks"),
                    theme(objectMapper, occMap.get("miss-you"), "window-rain-constellation", "Across The Miles Sky", "Trace 5 distant stars across realistic monsoon rain & ripples to ignite a warm glowing connection.", "emotional", "INTERACTIVE", false, 0, trackByTag.getOrDefault("miss-you", defaultTrack),
                            "#091322", "linear-gradient(180deg, #091322 0%, #164e63 58%, #0f172a 100%)", "#7dd3fc", "#fde68a", "raindrops", "rain", "twin-stars", "none", "glass", "centered", "CONSTELLATION_CONNECT", "Cormorant Garamond", "floating-hearts"),
                    theme(objectMapper, occMap.get("teachers-day"), "guiding-light-bulb", "Guiding Light Edition", "Pull the vintage brass bulb cord 3 times to fill the dark study with warm wisdom & glowing gratitude!", "special", "INTERACTIVE", false, 0, trackByTag.getOrDefault("graduation", defaultTrack),
                            "#0c211b", "radial-gradient(circle at 50% 30%, #065f46 0%, #0c211b 68%)", "#fde047", "#34d399", "golddust", "bokeh-orbs", "golden-quill", "none", "editorial", "centered", "BULB_GLOW", "Playfair Display", "swaying-decor")
            );

            Theme firstTheme = null;
            for (Theme candidate : desiredThemes) {
                Theme persisted = themeRepo.findBySlug(candidate.getSlug())
                        .map(existing -> {
                            boolean upgradeChalet = "snowfall-chalet".equals(existing.getSlug())
                                    && existing.getConfigJson() != null
                                    && existing.getConfigJson().contains("\"snowfall\"");
                            boolean upgradeHoli = ("holi-color-burst".equals(existing.getSlug())
                                    || "gulal-neon-bash".equals(existing.getSlug())
                                    || "vrindavan-pastel".equals(existing.getSlug()))
                                    && existing.getConfigJson() != null
                                    && !existing.getConfigJson().contains("\"holi-gulal\"");
                            if (upgradeChalet || upgradeHoli) {
                                existing.setConfigJson(candidate.getConfigJson());
                                existing.setDescription(candidate.getDescription());
                                return themeRepo.save(existing);
                            }
                            return existing;
                        })
                        .orElseGet(() -> themeRepo.save(candidate));
                if (firstTheme == null) {
                    firstTheme = persisted;
                }
            }

            // Seed sample published greeting /g/8xK92LmP if missing
            if (greetingRepo.count() == 0 && firstTheme != null) {
                Greeting sample = new Greeting();
                sample.setPublicId("demo-greeting-001");
                sample.setUser(demoUser);
                sample.setOccasion(occMap.get("birthday"));
                sample.setTheme(firstTheme);
                sample.setMusic(trackByTag.getOrDefault("birthday", defaultTrack));
                sample.setRecipientName("Rahul");
                sample.setSenderName("Aarav");
                sample.setRelationship("Best Friend");
                sample.setTone("Emotional");
                sample.setLanguage("English");
                sample.setEmotion("surprise");
                sample.setMessage("Happy Birthday, Rahul! From late-night chai runs to chasing our biggest dreams, every chapter is brighter with you around. Here is to an extraordinary year ahead!");
                sample.setSecretMessage("P.S. Check your inbox tonight — your concert tickets are waiting!");
                sample.setSurpriseRevealType("GIFT_BOX");
                sample.setExperienceType("INTERACTIVE");
                sample.setChaptersJson("[{\"title\":\"Chapter 1 · Midnight Chai\",\"date\":\"2021\",\"note\":\"That monsoon night we talked until sunrise about building big dreams.\"},{\"title\":\"Chapter 2 · Unstoppable Momentum\",\"date\":\"2024\",\"note\":\"Watching you crush every milestone with humour and heart.\"},{\"title\":\"Chapter 3 · The Best Year Yet\",\"date\":\"Today\",\"note\":\"Here is to new adventures, louder laughs, and zero limits!\"}]");
                sample.setStickersJson("[\"Birthday Legend\",\"Day One Crew\",\"Make A Wish\"]");
                sample.setStatus("PUBLISHED");
                sample = greetingRepo.save(sample);

                SharedLink link = new SharedLink();
                link.setGreeting(sample);
                link.setSlug("8xK92LmP");
                link.setIsPublic(true);
                link.setRevoked(false);
                sharedLinkRepo.save(link);

                GreetingReaction r1 = new GreetingReaction();
                r1.setGreeting(sample);
                r1.setEmoji("🥹");
                r1.setReactorName("Rahul");
                r1.setReplyMessage("Bro this genuinely made my day!! Best surprise ever.");
                reactionRepo.save(r1);
            }
        };
    }

    private Occasion occasion(String slug, String name, String desc, String cat, String icon, int order, String img) {
        Occasion o = new Occasion();
        o.setSlug(slug);
        o.setName(name);
        o.setDescription(desc);
        o.setCategory(cat);
        o.setIconName(icon);
        o.setDisplayOrder(order);
        o.setPreviewImageUrl(img);
        o.setIsActive(true);
        return o;
    }

    private MusicTrack track(String title, String artist, String mood, String tag, int dur, String url, boolean premium) {
        MusicTrack m = new MusicTrack();
        m.setTitle(title);
        m.setArtist(artist);
        m.setMood(mood);
        m.setOccasionTag(tag);
        m.setDurationSeconds(dur);
        m.setAudioUrl(url);
        m.setIsPremium(premium);
        m.setLicenseType("ROYALTY_FREE");
        m.setIsActive(true);
        return m;
    }

    private Theme theme(
            ObjectMapper mapper,
            Occasion occasion,
            String slug,
            String name,
            String desc,
            String emotion,
            String expType,
            boolean premium,
            int priceInr,
            MusicTrack music,
            String bg,
            String bgGradient,
            String accent,
            String secondary,
            String particle,
            String scene3d,
            String motif,
            String pattern,
            String cardStyle,
            String layout,
            String recommendedReveal,
            String font,
            String interactivePropOverride
    ) {
        Theme t = new Theme();
        t.setOccasion(occasion);
        t.setSlug(slug);
        t.setName(name);
        t.setDescription(desc);
        t.setEmotionTag(emotion);
        t.setExperienceType(expType);
        t.setPreviewImageUrl(occasion.getPreviewImageUrl());
        t.setIsPremium(premium);
        t.setPriceInr(priceInr);
        t.setRecommendedMusic(music);
        t.setIsActive(true);

        Map<String, Object> cfg = new LinkedHashMap<>();
        cfg.put("bg", bg);
        cfg.put("bgGradient", bgGradient);
        cfg.put("accent", accent);
        cfg.put("secondary", secondary);
        cfg.put("particle", particle);
        cfg.put("scene3d", scene3d);
        cfg.put("motif", motif);
        cfg.put("pattern", pattern);
        cfg.put("cardStyle", cardStyle);
        cfg.put("layout", layout);
        cfg.put("recommendedReveal", recommendedReveal);
        cfg.put("font", font);
        cfg.put("interactiveProp", interactivePropOverride != null
                ? interactivePropOverride
                : resolveInteractiveProp(motif, scene3d, particle));
        cfg.put("parallaxDepth", "immersive");
        cfg.put("safeZoneMode", "adaptive");
        try {
            t.setConfigJson(mapper.writeValueAsString(cfg));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize seeded theme config", e);
        }
        return t;
    }

    private String resolveInteractiveProp(String motif, String scene3d, String particle) {
        if ("colorsplash".equals(particle) || "holi-splash".equals(motif)) {
            return "color-splash";
        }
        if ("fireworks".equals(particle) || "fireworks".equals(scene3d) || "midnight-clock".equals(motif) || "champagne-rays".equals(motif)) {
            return "fireworks";
        }
        if ("balloons-pop".equals(motif) || "cloud-cradle".equals(motif) || "bunting-flags".equals(motif) || "trophy-burst".equals(motif) || "ribbon-banner".equals(motif) || "cake-sparkle".equals(motif)) {
            return "balloons";
        }
        if ("hearts".equals(particle) || "hearts".equals(scene3d) || "rose-silhouette".equals(motif) || "twin-stars".equals(motif)) {
            return "floating-hearts";
        }
        return "swaying-decor";
    }
}
