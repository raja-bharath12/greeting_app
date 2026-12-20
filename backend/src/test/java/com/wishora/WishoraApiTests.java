package com.wishora;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:wishoratest;MODE=MySQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
        "wishora.ai.gemini-api-key=",
        "wishora.ai.elevenlabs-api-key=",
        "wishora.ai.google-tts-api-key=",
        "wishora.firebase.enabled=false"
})
class WishoraApiTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private com.wishora.repository.GreetingRepository greetingRepository;

    private String demoToken() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"demo@wishora.com\",\"password\":\"Wishora123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void healthEndpointReturnsUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("wishora-backend"));
    }

    @Test
    void seededOccasionsAndUniqueThemesAreAvailable() throws Exception {
        mockMvc.perform(get("/api/occasions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(24))))
                .andExpect(jsonPath("$[0].slug").value("birthday"))
                .andExpect(jsonPath("$[0].themeCount", greaterThanOrEqualTo(3)));

        mockMvc.perform(get("/api/themes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(72))))
                .andExpect(jsonPath("$[?(@.isPremium == true)]", hasSize(0)))
                .andExpect(jsonPath("$[0].name").exists())
                .andExpect(jsonPath("$[0].occasionSlug").exists());
    }

    @Test
    void samplePublicGreetingReactionsAndOgMetadataWorkWithoutLogin() throws Exception {
        mockMvc.perform(get("/api/public/greetings/8xK92LmP"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Rahul"))
                .andExpect(jsonPath("$.senderName").value("Aarav"))
                .andExpect(jsonPath("$.occasionSlug").value("birthday"));

        mockMvc.perform(post("/api/public/greetings/8xK92LmP/reactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"emoji\":\"🎉\",\"reactorName\":\"Rahul\",\"replyMessage\":\"Loved the surprise!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emoji").value("🎉"))
                .andExpect(jsonPath("$.reactorName").value("Rahul"));

        mockMvc.perform(get("/api/public/greetings/8xK92LmP/preview-card.svg"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("For Rahul")));

        mockMvc.perform(get("/api/public/greetings/8xK92LmP/preview-card.png"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        mockMvc.perform(get("/share/8xK92LmP"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("og:title")))
                .andExpect(content().string(containsString("preview-card.png")));

        mockMvc.perform(get("/api/greetings/1"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/greetings/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"X\",\"senderName\":\"Y\",\"message\":\"Z\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedUserCanCreatePublishWithCustomSlugEventGiftAndAcceptRsvp() throws Exception {
        String createPayload = """
                {
                  "occasionId": 3,
                  "themeId": 10,
                  "recipientName": "Meera",
                  "senderName": "Karthik",
                  "message": "Join us to celebrate!",
                  "experienceType": "INTERACTIVE",
                  "surpriseRevealType": "GIFT_BOX",
                  "eventConfigJson": "{\\"rsvpEnabled\\":true,\\"eventTitle\\":\\"Engagement Gala\\",\\"venueName\\":\\"Taj Coromandel\\"}",
                  "giftConfigJson": "{\\"giftEnabled\\":true,\\"giftTitle\\":\\"Shagun Envelope\\",\\"giftCodeOrLink\\":\\"GIFT-2026\\"}",
                  "media": [{"mediaType":"PHOTO","mediaUrl":"https://example.com/p.jpg","caption":"Us","filterPreset":"golden-hour","frameStyle":"polaroid","stickerTag":"Forever"}]
                }
                """;
        // Anonymous create must be rejected
        mockMvc.perform(post("/api/greetings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isUnauthorized());

        String token = demoToken();
        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media[0].filterPreset").value("golden-hour"))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(created.getResponse().getContentAsString());
        long greetingId = createdNode.get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"meera-gala-2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.slug").value("meera-gala-2026"));

        mockMvc.perform(post("/api/public/greetings/meera-gala-2026/rsvp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"guestName\":\"Ananya\",\"attending\":\"YES\",\"guestCount\":2,\"note\":\"Can't wait!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.guestName").value("Ananya"))
                .andExpect(jsonPath("$.guestCount").value(2));

        mockMvc.perform(get("/api/public/greetings/meera-gala-2026"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Meera"))
                .andExpect(jsonPath("$.rsvps", hasSize(1)))
                .andExpect(jsonPath("$.media[0].frameStyle").value("polaroid"));
    }

    @Test
    void aiMessageAndDesignStudioWorkInDevelopmentMode() throws Exception {
        // Anonymous AI endpoint must be rejected
        mockMvc.perform(post("/api/ai/generate-message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasion\":\"Birthday\",\"recipientName\":\"Priya\"}"))
                .andExpect(status().isUnauthorized());

        String token = demoToken();
        mockMvc.perform(post("/api/ai/generate-message")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasion\":\"Birthday\",\"recipientName\":\"Priya\",\"relationship\":\"Sister\",\"tone\":\"Emotional\",\"language\":\"English\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.mode").exists());

        mockMvc.perform(post("/api/ai/suggest-design")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasion\":\"Diwali\",\"emotion\":\"smile\",\"recipientName\":\"Ananya\",\"senderName\":\"Aarav\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recommendedThemeName").isNotEmpty())
                .andExpect(jsonPath("$.suggestedRevealType").value("DIYA_LIGHT"))
                .andExpect(jsonPath("$.captionIdeas", hasSize(3)));

        mockMvc.perform(get("/api/ai/voices")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(10)));

        mockMvc.perform(get("/api/ai/voices").param("language", "Tamil")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].langCode").value("ta-IN"));

        mockMvc.perform(post("/api/ai/generate-voice")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"இனிய பிறந்தநாள் வாழ்த்துக்கள்!\",\"voiceId\":\"ta-IN-male\",\"language\":\"Tamil\",\"gender\":\"MALE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voiceId").value("ta-IN-male"))
                .andExpect(jsonPath("$.audioUrl").isNotEmpty());
    }

    @Test
    void builtInMusicTracksServeSelfHostedAudio() throws Exception {
        MvcResult musicRes = mockMvc.perform(get("/api/music"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].audioUrl", containsString("/api/music/tracks/")))
                .andReturn();
        String firstAudioUrl = objectMapper.readTree(musicRes.getResponse().getContentAsString()).get(0).get("audioUrl").asText();
        MvcResult streamRes = mockMvc.perform(get(firstAudioUrl))
                .andExpect(status().isOk())
                .andReturn();
        org.junit.jupiter.api.Assertions.assertTrue(streamRes.getResponse().getContentAsByteArray().length > 10000);
    }

    @Test
    void messageLinksPublicWallPrivateInboxAndRepliesWork() throws Exception {
        mockMvc.perform(get("/api/message-links")).andExpect(status().isUnauthorized());

        String token = demoToken();
        MvcResult publicWall = mockMvc.perform(post("/api/message-links")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Ask Raja\",\"prompt\":\"Drop a question!\",\"visibilityMode\":\"TWO_WAY_THREAD\",\"allowAnonymous\":true,\"customSlug\":\"ask-raja-test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("ask-raja-test"))
                .andReturn();
        long wallId = objectMapper.readTree(publicWall.getResponse().getContentAsString()).get("id").asLong();

        MvcResult entryRes = mockMvc.perform(post("/api/public/message-links/ask-raja-test/responses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senderName\":\"Karthik\",\"anonymous\":false,\"emoji\":\"🎉\",\"message\":\"Love the app!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senderName").value("Karthik"))
                .andReturn();
        long entryId = objectMapper.readTree(entryRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/message-links/entries/" + entryId + "/reply")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reply\":\"Thanks Karthik!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.creatorReply").value("Thanks Karthik!"));

        mockMvc.perform(get("/api/public/message-links/ask-raja-test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entries", hasSize(1)))
                .andExpect(jsonPath("$.entries[0].creatorReply").value("Thanks Karthik!"));

        // Private inbox with passcode must never expose entries publicly
        mockMvc.perform(post("/api/message-links")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Secret Notes\",\"visibilityMode\":\"PRIVATE_INBOX\",\"passcode\":\"vip99\",\"customSlug\":\"secret-test\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/public/message-links/secret-test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordRequired").value(true))
                .andExpect(jsonPath("$.entries", hasSize(0)));

        mockMvc.perform(post("/api/public/message-links/secret-test/responses")
                        .header("X-Message-Passcode", "vip99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"anonymous\":true,\"message\":\"Hidden feedback\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/public/message-links/secret-test")
                        .header("X-Message-Passcode", "vip99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordRequired").value(false))
                .andExpect(jsonPath("$.entries", hasSize(0))); // Strictly private!

        mockMvc.perform(get("/api/message-links/" + wallId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entries", hasSize(1)));
    }

    @Test
    void photoUploadLimitAllowsTwentyFiveAndRejectsTwentySix() throws Exception {
        String token = demoToken();
        String twentyFiveItems = buildMediaJson(25);
        mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"A\",\"senderName\":\"B\",\"message\":\"Hello\",\"media\":" + twentyFiveItems + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media", hasSize(25)));

        String twentySixItems = buildMediaJson(26);
        mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"A\",\"senderName\":\"B\",\"message\":\"Hello\",\"media\":" + twentySixItems + "}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerUpdateProfileChangePasswordAndClaimGuestWork() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().is4xxClientError());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Priya Nair\",\"email\":\"priya.test@example.com\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());

        MvcResult registered = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Priya Nair\",\"email\":\"priya.test@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.name").value("Priya Nair"))
                .andReturn();

        String token = objectMapper.readTree(registered.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(put("/api/auth/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Priya Menon\",\"avatarUrl\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Priya Menon"));

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"WrongPass!\",\"newPassword\":\"NewStrongPass99!\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"StrongPass123!\",\"newPassword\":\"NewStrongPass99!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("updated"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"priya.test@example.com\",\"password\":\"NewStrongPass99!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        // Anonymous creation must be rejected after security hardening
        mockMvc.perform(post("/api/greetings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Kiran\",\"senderName\":\"Priya\",\"message\":\"Cheers!\"}"))
                .andExpect(status().isUnauthorized());

        // Legacy unowned published greetings can still be claimed by a signed-in user
        MvcResult guest = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Kiran\",\"senderName\":\"Priya\",\"message\":\"Cheers!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        long guestId = objectMapper.readTree(guest.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + guestId + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"guest-claim-2026\"}"))
                .andExpect(status().isOk());

        com.wishora.entity.Greeting unowned = greetingRepository.findById(guestId).orElseThrow();
        unowned.setUser(null);
        greetingRepository.save(unowned);

        mockMvc.perform(post("/api/auth/claim-guest")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"slugs\":[\"guest-claim-2026\",\"8xK92LmP\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claimed").value(1));
    }

    @Test
    void forgotPasswordResetPasswordAndGoogleDevLoginWork() throws Exception {
        mockMvc.perform(get("/api/auth/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.googleDevEnabled").value(true));

        MvcResult googleRes = mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik.google@example.com\",\"name\":\"Karthik Google\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("karthik.google@example.com"))
                .andExpect(jsonPath("$.mode").value("google-dev"))
                .andReturn();
        assert objectMapper.readTree(googleRes.getResponse().getContentAsString()).get("token").asText().length() > 10;

        MvcResult forgotRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik.google@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("sent"))
                .andExpect(jsonPath("$.devResetCode").isNotEmpty())
                .andReturn();

        String devCode = objectMapper.readTree(forgotRes.getResponse().getContentAsString())
                .get("devResetCode").asText();

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik.google@example.com\",\"code\":\"000000\",\"newPassword\":\"ResetPass123!\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik.google@example.com\",\"code\":\"" + devCode + "\",\"newPassword\":\"ResetPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("karthik.google@example.com"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik.google@example.com\",\"password\":\"ResetPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void realTimeNotificationsInboxAndMarkReadWork() throws Exception {
        mockMvc.perform(get("/api/notifications"))
                .andExpect(status().is4xxClientError());

        mockMvc.perform(get("/api/notifications/stream"))
                .andExpect(status().is4xxClientError());

        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Notify Sender\",\"email\":\"notify.sender@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(reg.getResponse().getContentAsString()).get("token").asText();

        MvcResult g1Res = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Aarav\",\"senderName\":\"Notify Sender\",\"message\":\"Happy Birthday Aarav!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        long greeting1Id = objectMapper.readTree(g1Res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greeting1Id + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"notify-a-2026\"}"))
                .andExpect(status().isOk());

        MvcResult g2Res = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Meera\",\"senderName\":\"Notify Sender\",\"message\":\"Celebrate together!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        long greeting2Id = objectMapper.readTree(g2Res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greeting2Id + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"notify-b-2026\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/public/greetings/notify-a-2026/reactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"emoji\":\"🎉\",\"reactorName\":\"Aarav\",\"replyMessage\":\"So thoughtful, thank you!\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/public/greetings/notify-b-2026/rsvp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"guestName\":\"Meera\",\"attending\":\"YES\",\"guestCount\":3,\"note\":\"Coming with family!\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].seenBySender").value(false))
                .andExpect(jsonPath("$.items[1].seenBySender").value(false));

        mockMvc.perform(post("/api/notifications/mark-read")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"greetingId\":" + greeting1Id + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        mockMvc.perform(post("/api/notifications/mark-read")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(get("/api/notifications/stream")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void customMusicUploadClipWindowAndExtendedDurationPersist() throws Exception {
        MockMultipartFile songFile = new MockMultipartFile(
                "file",
                "fav-bgm.m4a",
                "audio/mp4",
                "fake-m4a-audio-bytes".getBytes()
        );

        String token = demoToken();
        MvcResult uploadRes = mockMvc.perform(multipart("/api/media/upload")
                        .file(songFile)
                        .param("folder", "music")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(containsString("/api/media/files/music/")))
                .andReturn();

        String musicUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("url").asText();

        mockMvc.perform(get(musicUrl))
                .andExpect(status().isOk())
                .andExpect(content().bytes("fake-m4a-audio-bytes".getBytes()));

        String createBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Shyam",
                  "senderName": "Raja",
                  "message": "Happy Birthday Nanba!",
                  "customMusicUrl": "%s",
                  "customMusicTitle": "Friendship Anthem",
                  "musicStartSec": 42.5,
                  "musicDurationSec": 30.0
                }
                """.formatted(musicUrl);

        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.musicTitle").value("Friendship Anthem"))
                .andExpect(jsonPath("$.musicAudioUrl").value(musicUrl))
                .andExpect(jsonPath("$.musicStartSec").value(42.5))
                .andExpect(jsonPath("$.musicDurationSec").value(30.0))
                .andReturn();

        long id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        String extendBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Shyam",
                  "senderName": "Raja",
                  "message": "Happy Birthday Nanba!",
                  "customMusicUrl": "%s",
                  "customMusicTitle": "Friendship Anthem Extended",
                  "musicStartSec": 35.0,
                  "musicDurationSec": 60.0
                }
                """.formatted(musicUrl);

        mockMvc.perform(put("/api/greetings/" + id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(extendBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.musicDurationSec").value(60.0));

        mockMvc.perform(post("/api/greetings/" + id + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"shyam-music-test\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/public/greetings/shyam-music-test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.musicTitle").value("Friendship Anthem Extended"))
                .andExpect(jsonPath("$.musicAudioUrl").value(musicUrl))
                .andExpect(jsonPath("$.musicStartSec").value(35.0))
                .andExpect(jsonPath("$.musicDurationSec").value(60.0));
    }

    @Test
    void expiredLinkPurgesGreetingDataPhotosAndCustomMusic() throws Exception {
        String token = demoToken();
        MockMultipartFile photoFile = new MockMultipartFile(
                "file", "expire-photo.jpg", "image/jpeg", "photo-bytes-123".getBytes()
        );
        MvcResult photoUpload = mockMvc.perform(multipart("/api/media/upload")
                        .file(photoFile)
                        .param("folder", "photos")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode photoJson = objectMapper.readTree(photoUpload.getResponse().getContentAsString());
        String photoUrl = photoJson.get("url").asText();
        String photoKey = photoJson.get("key").asText();

        MockMultipartFile songFile = new MockMultipartFile(
                "file", "expire-song.mp3", "audio/mpeg", "song-bytes-456".getBytes()
        );
        MvcResult songUpload = mockMvc.perform(multipart("/api/media/upload")
                        .file(songFile)
                        .param("folder", "music")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        String songUrl = objectMapper.readTree(songUpload.getResponse().getContentAsString()).get("url").asText();

        String createBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Temporary Recipient",
                  "senderName": "Temporary Sender",
                  "message": "This secret wish should self-destruct on expiry.",
                  "customMusicUrl": "%s",
                  "customMusicTitle": "Temp Song",
                  "musicStartSec": 5.0,
                  "musicDurationSec": 20.0,
                  "media": [
                    {
                      "mediaType": "PHOTO",
                      "mediaUrl": "%s",
                      "storageKey": "%s",
                      "sortOrder": 0
                    }
                  ]
                }
                """.formatted(songUrl, photoUrl, photoKey);

        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();
        long greetingId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"expire-purge-2026\",\"expiresAt\":\"2020-01-01T00:00:00Z\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get(photoUrl)).andExpect(status().isOk());
        mockMvc.perform(get(songUrl)).andExpect(status().isOk());

        mockMvc.perform(get("/api/public/greetings/expire-purge-2026"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("expired")));

        mockMvc.perform(get("/api/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());

        mockMvc.perform(get(photoUrl)).andExpect(status().isNotFound());
        mockMvc.perform(get(songUrl)).andExpect(status().isNotFound());
    }

    @Test
    void customOccasionNamePersistsAcrossGreetingDraftAndPublicView() throws Exception {
        String token = demoToken();
        String createBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Princy",
                  "senderName": "Albert",
                  "message": "Happy 1st Work Anniversary!",
                  "customOccasionName": "Work Anniversary"
                }
                """;

        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.occasionName").value("Work Anniversary"))
                .andReturn();
        long greetingId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"work-anniv-2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.occasionName").value("Work Anniversary"));

        mockMvc.perform(get("/api/public/greetings/work-anniv-2026"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.occasionName").value("Work Anniversary"));

        String updateToSeededBody = """
                {
                  "occasionId": 2,
                  "themeId": 1,
                  "recipientName": "Princy",
                  "senderName": "Albert",
                  "message": "Happy Anniversary!",
                  "customOccasionName": "Anniversary"
                }
                """;

        mockMvc.perform(put("/api/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateToSeededBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.occasionId").value(2))
                .andExpect(jsonPath("$.occasionName").value("Anniversary"));
    }

    @Test
    void publicOpenLogsViewerNamesAndMarkReadClearsSingleAndScopedNotifications() throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Open Tracker Sender\",\"email\":\"opentrack@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(reg.getResponse().getContentAsString()).get("token").asText();

        MvcResult gRes = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Group Friends\",\"senderName\":\"Open Tracker Sender\",\"message\":\"Welcome everyone!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        long greetingId = objectMapper.readTree(gRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"group-open-2026\"}"))
                .andExpect(status().isOk());

        // Pre-check with countOpen=false does not bump openCount before viewer submits name
        mockMvc.perform(get("/api/public/greetings/group-open-2026?countOpen=false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Group Friends"));

        mockMvc.perform(get("/api/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.openCount").value(0))
                .andExpect(jsonPath("$.opens", hasSize(0)));

        mockMvc.perform(post("/api/public/greetings/group-open-2026/open")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"viewerName\":\"Karthik\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.viewerName").value("Karthik"));

        mockMvc.perform(post("/api/public/greetings/group-open-2026/open")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"viewerName\":\"Divya\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.viewerName").value("Divya"));

        mockMvc.perform(get("/api/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.openCount").value(2))
                .andExpect(jsonPath("$.opens", hasSize(2)));

        MvcResult inboxRes = mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andReturn();

        String firstEventId = objectMapper.readTree(inboxRes.getResponse().getContentAsString())
                .get("items").get(0).get("eventId").asText();

        mockMvc.perform(post("/api/notifications/mark-read")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":\"" + firstEventId + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        mockMvc.perform(post("/api/notifications/mark-read")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"greetingId\":" + greetingId + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void videoCardUploadAndBackgroundAssetsPersistThroughPublish() throws Exception {
        String token = demoToken();
        MockMultipartFile movFile = new MockMultipartFile(
                "file", "memory-clip.mov", "video/quicktime", "quicktime-clip-bytes".getBytes()
        );
        MvcResult uploadRes = mockMvc.perform(multipart("/api/media/upload")
                        .file(movFile)
                        .param("folder", "media-videos")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(containsString("/api/media/files/media-videos/")))
                .andReturn();
        String videoUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("url").asText();

        String createBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Rohan",
                  "senderName": "Karan",
                  "message": "Cheers to our favorite memories!",
                  "customThemeConfigJson": "{\\"bgMode\\":\\"video\\",\\"fullPageVideoUrl\\":\\"%s\\"}",
                  "media": [
                    {
                      "mediaType": "VIDEO",
                      "mediaUrl": "%s",
                      "sortOrder": 0
                    }
                  ]
                }
                """.formatted(videoUrl, videoUrl);

        mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media[0].mediaType").value("VIDEO"))
                .andExpect(jsonPath("$.media[0].mediaUrl").value(videoUrl));
    }

    @Test
    void postOpenExpirySetsExpiresAtOnFirstOpenAndExpandedAudioUploadsWork() throws Exception {
        String authRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"TimingTester\",\"email\":\"timing-" + System.nanoTime() + "@test.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = objectMapper.readTree(authRes).get("token").asText();

        MockMultipartFile wmaAudio = new MockMultipartFile(
                "file", "voice-note.wma", "application/octet-stream", "fake-wma-bytes".getBytes()
        );
        mockMvc.perform(multipart("/api/media/upload")
                        .file(wmaAudio)
                        .param("folder", "music")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(containsString("/api/media/files/music/")))
                .andExpect(jsonPath("$.mimeType").value("audio/x-ms-wma"));

        MockMultipartFile cafAudio = new MockMultipartFile(
                "file", "iphone-memo.caf", "audio/x-caf", "fake-caf-bytes".getBytes()
        );
        mockMvc.perform(multipart("/api/media/upload")
                        .file(cafAudio)
                        .param("folder", "music")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mimeType").value("audio/x-caf"));

        String created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Meera\",\"senderName\":\"Raj\",\"message\":\"Timed greeting\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long gid = objectMapper.readTree(created).get("id").asLong();

        String published = mockMvc.perform(post("/api/greetings/" + gid + "/publish")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"expireAfterOpenMinutes\":60}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.expireAfterOpenMinutes").value(60))
                .andExpect(jsonPath("$.sharedLink.expiresAt").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        String slug = objectMapper.readTree(published).get("sharedLink").get("slug").asText();

        mockMvc.perform(post("/api/public/greetings/" + slug + "/open")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"viewerName\":\"Meera\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/greetings/" + gid)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.firstOpenedAt").exists())
                .andExpect(jsonPath("$.sharedLink.expiresAt").exists());
    }

    private String buildMediaJson(int count) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < count; i++) {
            if (i > 0) sb.append(',');
            sb.append("{\"mediaType\":\"PHOTO\",\"mediaUrl\":\"https://example.com/p").append(i).append(".jpg\"}");
        }
        sb.append(']');
        return sb.toString();
    }
}
