package com.wishora;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wishora.security.FirebaseTokenVerifier;
import com.wishora.security.FirebaseTokenVerifier.VerifiedFirebaseUser;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:wishoraadmintests;MODE=MySQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
        "wishora.ai.gemini-api-key=",
        "wishora.ai.elevenlabs-api-key=",
        "wishora.ai.google-tts-api-key=",
        "wishora.admin.allowed-email=bharathraja171@gmail.com"
})
class AdminModerationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private FirebaseTokenVerifier firebaseTokenVerifier;

    @Test
    void onlyVerifiedAdminGmailCanAccessAdminConsoleAndDevSpoofingIsBlocked() throws Exception {
        when(firebaseTokenVerifier.isFirebaseEnabled()).thenReturn(true);
        when(firebaseTokenVerifier.verify("valid-admin-token")).thenReturn(Optional.of(
                new VerifiedFirebaseUser("fb-admin-uid", "bharathraja171@gmail.com", true, "Bharath Raja", null)
        ));
        when(firebaseTokenVerifier.verify("valid-normal-google-token")).thenReturn(Optional.of(
                new VerifiedFirebaseUser("fb-user-uid", "normal.user@gmail.com", true, "Normal User", null)
        ));

        // Unauthenticated requests to /api/admin/** are rejected
        mockMvc.perform(get("/api/admin/overview"))
                .andExpect(status().isUnauthorized());

        // Legacy demo admin account is no longer seeded as admin
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@wishora.com\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isUnauthorized());

        // Attempting to register, password-login, or dev-google-spoof the admin Gmail is rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Spoof\",\"email\":\"bharathraja171@gmail.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"bharathraja171@gmail.com\",\"name\":\"Spoof\"}"))
                .andExpect(status().isUnauthorized());

        // Normal Firebase Google user gets USER role and cannot access /api/admin/**
        MvcResult normalLogin = mockMvc.perform(post("/api/auth/firebase")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"valid-normal-google-token\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andReturn();
        String normalToken = objectMapper.readTree(normalLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/overview").header("Authorization", "Bearer " + normalToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/greetings").header("Authorization", "Bearer " + normalToken))
                .andExpect(status().isForbidden());

        // Verified Firebase Google login for bharathraja171@gmail.com grants ADMIN access
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/firebase")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"valid-admin-token\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("bharathraja171@gmail.com"))
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/overview").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").isNumber())
                .andExpect(jsonPath("$.activeGreetings").isNumber());

        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].email", hasItem("bharathraja171@gmail.com")));
    }

    @Test
    void adminCanInspectBlockUnblockDeleteGreetingsAndSuspendUsers() throws Exception {
        when(firebaseTokenVerifier.isFirebaseEnabled()).thenReturn(true);
        when(firebaseTokenVerifier.verify("valid-admin-token-2")).thenReturn(Optional.of(
                new VerifiedFirebaseUser("fb-admin-uid-2", "bharathraja171@gmail.com", true, "Bharath Raja", null)
        ));

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/firebase")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"valid-admin-token-2\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode adminJson = objectMapper.readTree(adminLogin.getResponse().getContentAsString());
        String adminToken = adminJson.get("token").asText();
        long adminUserId = adminJson.get("user").get("id").asLong();

        // Register a creator user
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Creator Sam\",\"email\":\"sam.creator@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode regJson = objectMapper.readTree(reg.getResponse().getContentAsString());
        String userToken = regJson.get("token").asText();
        long userId = regJson.get("user").get("id").asLong();

        // Upload a photo and create + publish a greeting
        MockMultipartFile photoFile = new MockMultipartFile(
                "file", "mod-photo.jpg", "image/jpeg", "sample-image-bytes".getBytes()
        );
        MvcResult photoUpload = mockMvc.perform(multipart("/api/media/upload")
                        .file(photoFile)
                        .param("folder", "photos")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode photoNode = objectMapper.readTree(photoUpload.getResponse().getContentAsString());
        String photoUrl = photoNode.get("url").asText();
        String photoKey = photoNode.get("key").asText();

        String createBody = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Ananya",
                  "senderName": "Sam",
                  "message": "Happy Birthday Ananya!",
                  "media": [{"mediaType":"PHOTO","mediaUrl":"%s","storageKey":"%s","sortOrder":0}]
                }
                """.formatted(photoUrl, photoKey);

        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();
        long greetingId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"customSlug\":\"sam-ananya-safe-test\"}"))
                .andExpect(status().isOk());

        // Admin sees the active greeting in /api/admin/greetings?status=ACTIVE
        mockMvc.perform(get("/api/admin/greetings")
                        .param("status", "ACTIVE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug", hasItem("sam-ananya-safe-test")));

        // Admin blocks the greeting for safety
        mockMvc.perform(post("/api/admin/greetings/" + greetingId + "/block")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Spam link reported\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(true))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.lifecycleState").value("BLOCKED"));

        // Public endpoints and creator re-publish/edit are blocked
        mockMvc.perform(get("/api/public/greetings/sam-ananya-safe-test"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("blocked by an administrator")));

        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occasionId\":1,\"themeId\":1,\"recipientName\":\"Ananya\",\"senderName\":\"Sam\",\"message\":\"Edited\"}"))
                .andExpect(status().isBadRequest());

        // Active filter excludes blocked greeting; BLOCKED filter includes it
        mockMvc.perform(get("/api/admin/greetings")
                        .param("status", "ACTIVE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug", not(hasItem("sam-ananya-safe-test"))));

        mockMvc.perform(get("/api/admin/greetings")
                        .param("status", "BLOCKED")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug", hasItem("sam-ananya-safe-test")));

        // Admin unblocks greeting -> public viewing works again
        mockMvc.perform(post("/api/admin/greetings/" + greetingId + "/unblock")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(false))
                .andExpect(jsonPath("$.active").value(true));

        mockMvc.perform(get("/api/public/greetings/sam-ananya-safe-test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Ananya"));

        // Admin cannot block themselves
        mockMvc.perform(post("/api/admin/users/" + adminUserId + "/block")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Self test\"}"))
                .andExpect(status().isBadRequest());

        // Admin suspends creator user -> user's token & login & public greeting are all blocked
        mockMvc.perform(post("/api/admin/users/" + userId + "/block")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Repeated policy violation\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(true));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(containsString("suspended")));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sam.creator@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/public/greetings/sam-ananya-safe-test"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("blocked by an administrator")));

        // Admin unblocks user -> public greeting works again
        mockMvc.perform(post("/api/admin/users/" + userId + "/unblock")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(false));

        mockMvc.perform(get("/api/public/greetings/sam-ananya-safe-test"))
                .andExpect(status().isOk());

        // Admin permanently deletes the greeting -> greeting and uploaded photo are purged
        mockMvc.perform(delete("/api/admin/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("deleted"));

        mockMvc.perform(get("/api/public/greetings/sam-ananya-safe-test"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get(photoUrl))
                .andExpect(status().isNotFound());
    }
}
