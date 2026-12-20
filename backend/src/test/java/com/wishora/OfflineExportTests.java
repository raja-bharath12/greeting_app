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

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:wishoraexporttests;MODE=MySQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
        "wishora.ai.gemini-api-key=",
        "wishora.ai.elevenlabs-api-key=",
        "wishora.ai.google-tts-api-key=",
        "wishora.admin.allowed-email=bharathraja171@gmail.com"
})
class OfflineExportTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private FirebaseTokenVerifier firebaseTokenVerifier;

    @Test
    void ownerAndAuthorizedRecipientCanExportHtmlPdfPngAndVideoRespectingLocksAndAdminBlocks() throws Exception {
        when(firebaseTokenVerifier.isFirebaseEnabled()).thenReturn(true);
        when(firebaseTokenVerifier.verify("admin-export-token")).thenReturn(Optional.of(
                new VerifiedFirebaseUser("fb-admin-exp", "bharathraja171@gmail.com", true, "Bharath Raja", null)
        ));

        // Register sender & another user
        MvcResult ownerReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sender Priya\",\"email\":\"priya.export@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String ownerToken = objectMapper.readTree(ownerReg.getResponse().getContentAsString()).get("token").asText();

        MvcResult otherReg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Other User\",\"email\":\"other.export@example.com\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String otherToken = objectMapper.readTree(otherReg.getResponse().getContentAsString()).get("token").asText();

        // Create real PNG image bytes
        BufferedImage sampleImg = new BufferedImage(320, 240, BufferedImage.TYPE_INT_RGB);
        Graphics2D g2d = sampleImg.createGraphics();
        g2d.setColor(Color.MAGENTA);
        g2d.fillRect(0, 0, 320, 240);
        g2d.dispose();
        ByteArrayOutputStream pngOut = new ByteArrayOutputStream();
        ImageIO.write(sampleImg, "png", pngOut);

        MockMultipartFile photoFile = new MockMultipartFile("file", "memory.png", "image/png", pngOut.toByteArray());
        // Anonymous upload must be rejected now that endpoints require auth
        mockMvc.perform(multipart("/api/media/upload").file(photoFile).param("folder", "photos"))
                .andExpect(status().isUnauthorized());
        MvcResult photoUpload = mockMvc.perform(multipart("/api/media/upload").file(photoFile).param("folder", "photos")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode photoJson = objectMapper.readTree(photoUpload.getResponse().getContentAsString());
        String photoUrl = photoJson.get("url").asText();
        String photoKey = photoJson.get("key").asText();

        MockMultipartFile audioFile = new MockMultipartFile("file", "bgm.wav", "audio/wav", "RIFFfakewavbytes".getBytes(StandardCharsets.UTF_8));
        MvcResult audioUpload = mockMvc.perform(multipart("/api/media/upload").file(audioFile).param("folder", "music")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andReturn();
        String musicUrl = objectMapper.readTree(audioUpload.getResponse().getContentAsString()).get("url").asText();

        // Create greeting with chapters, secret note, photo, music, and </script> injection payload
        String createPayload = """
                {
                  "occasionId": 1,
                  "themeId": 1,
                  "recipientName": "Kiran </script>",
                  "senderName": "Priya",
                  "message": "Happy Birthday! Wishing you endless joy and warmth.",
                  "secretMessage": "Check your gift box tonight!",
                  "chaptersJson": "[{\\"title\\":\\"Chapter 1\\",\\"date\\":\\"2024\\",\\"note\\":\\"Best trip ever!\\"}]",
                  "stickersJson": "[\\"Legend\\"]",
                  "customMusicUrl": "%s",
                  "customMusicTitle": "Our Song",
                  "media": [{"mediaType":"PHOTO","mediaUrl":"%s","storageKey":"%s","caption":"Beach Sunset","sortOrder":0}]
                }
                """.formatted(musicUrl, photoUrl, photoKey);

        MvcResult created = mockMvc.perform(post("/api/greetings")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isOk())
                .andReturn();
        long greetingId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Unauthorized user cannot download owner's draft
        mockMvc.perform(get("/api/greetings/" + greetingId + "/download/offline.html")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isUnauthorized());

        // Owner can download DRAFT in offline.html, keepsake.pdf, and card.png
        MvcResult htmlRes = mockMvc.perform(get("/api/greetings/" + greetingId + "/download/offline.html")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString(".html")))
                .andReturn();
        String html = htmlRes.getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertTrue(html.contains("<!DOCTYPE html>"));
        assertTrue(html.contains("data:image/png;base64,"));
        assertTrue(html.contains("data:audio/wav;base64,"));
        assertTrue(html.contains("object-fit: contain"));
        assertTrue(html.contains("photoLayout"));
        assertFalse(html.contains("Kiran </script>")); // must be escaped inside JSON/title
        assertTrue(html.contains("Kiran \\u003c/script\\u003e"));

        MvcResult pdfRes = mockMvc.perform(get("/api/greetings/" + greetingId + "/download/keepsake.pdf")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        String pdfStr = new String(pdfBytes, StandardCharsets.ISO_8859_1);
        assertTrue(pdfStr.startsWith("%PDF-1.4"));
        assertTrue(pdfStr.contains("/Count 3")); // Cover+Letter, Chapters, Photo Album
        assertTrue(pdfStr.trim().endsWith("%%EOF"));

        MvcResult pngRes = mockMvc.perform(get("/api/greetings/" + greetingId + "/download/card.png")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andReturn();
        BufferedImage decodedPoster = ImageIO.read(new ByteArrayInputStream(pngRes.getResponse().getContentAsByteArray()));
        assertNotNull(decodedPoster);
        assertEquals(1080, decodedPoster.getWidth());
        assertEquals(1350, decodedPoster.getHeight());

        // Video endpoint either returns MP4 (if ffmpeg is installed) or clean 503 FFMPEG_UNAVAILABLE
        MvcResult videoRes = mockMvc.perform(get("/api/greetings/" + greetingId + "/download/video.mp4")
                        .header("Authorization", "Bearer " + ownerToken))
                .andReturn();
        int vStatus = videoRes.getResponse().getStatus();
        assertTrue(vStatus == 200 || vStatus == 503);
        if (vStatus == 503) {
            assertEquals("FFMPEG_UNAVAILABLE",
                    objectMapper.readTree(videoRes.getResponse().getContentAsString()).get("code").asText());
        }

        // Publish with passcode
        mockMvc.perform(post("/api/greetings/" + greetingId + "/publish")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isPublic\":true,\"password\":\"pass99\",\"customSlug\":\"kiran-export-2026\"}"))
                .andExpect(status().isOk());

        // Public download blocked without passcode
        mockMvc.perform(get("/api/public/greetings/kiran-export-2026/download/offline.html"))
                .andExpect(status().isUnauthorized());

        // Public download succeeds with passcode header
        mockMvc.perform(get("/api/public/greetings/kiran-export-2026/download/keepsake.pdf")
                        .header("X-Greeting-Password", "pass99"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // Disable link password via dedicated toggle endpoint -> open link works without passcode
        mockMvc.perform(post("/api/greetings/" + greetingId + "/link-password")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":false,\"password\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.passwordProtected").value(false));

        mockMvc.perform(get("/api/public/greetings/kiran-export-2026/download/offline.html"))
                .andExpect(status().isOk());

        // Enabling password with blank string is rejected cleanly
        mockMvc.perform(post("/api/greetings/" + greetingId + "/link-password")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":true,\"password\":\"   \"}"))
                .andExpect(status().isBadRequest());

        // Re-enable link password -> public download blocked again without passcode
        mockMvc.perform(post("/api/greetings/" + greetingId + "/link-password")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":true,\"password\":\"pass99\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sharedLink.passwordProtected").value(true));

        mockMvc.perform(get("/api/public/greetings/kiran-export-2026/download/offline.html"))
                .andExpect(status().isUnauthorized());

        // Admin blocks greeting -> both public and owner downloads are denied, then clean up
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/firebase")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"admin-export-token\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(post("/api/admin/greetings/" + greetingId + "/block")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Policy check\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/public/greetings/kiran-export-2026/download/offline.html")
                        .header("X-Greeting-Password", "pass99"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/greetings/" + greetingId + "/download/offline.html")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/greetings/" + greetingId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }
}
