package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.service.AiMessageService;
import com.wishora.service.AiVoiceService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiMessageService aiMessageService;
    private final AiVoiceService aiVoiceService;

    public AiController(AiMessageService aiMessageService, AiVoiceService aiVoiceService) {
        this.aiMessageService = aiMessageService;
        this.aiVoiceService = aiVoiceService;
    }

    @GetMapping("/voices")
    public List<VoicePresetDto> listVoices(@RequestParam(required = false) String language) {
        return aiVoiceService.getVoiceCatalog(language);
    }

    @PostMapping("/generate-message")
    public AiMessageResponse generateMessage(@Valid @RequestBody AiMessageRequest request) {
        return aiMessageService.generate(request);
    }

    @PostMapping("/suggest-design")
    public AiDesignSuggestResponse suggestDesign(@Valid @RequestBody AiDesignSuggestRequest request) {
        return aiMessageService.suggestDesign(request);
    }

    @PostMapping("/generate-voice")
    public AiVoiceResponse generateVoice(@Valid @RequestBody AiVoiceRequest request) {
        return aiVoiceService.generateVoice(request);
    }
}
