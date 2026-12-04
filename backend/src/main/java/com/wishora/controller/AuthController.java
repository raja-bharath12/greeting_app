package com.wishora.controller;

import com.wishora.dto.WishoraDtos.*;
import com.wishora.security.AuthenticatedUser;
import com.wishora.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/firebase")
    public AuthResponse firebaseLogin(@Valid @RequestBody FirebaseLoginRequest request) {
        return authService.loginWithFirebase(request);
    }

    @GetMapping("/config")
    public AuthConfigDto config() {
        return authService.getAuthConfig();
    }

    @PostMapping("/google")
    public AuthResponse googleLogin(@Valid @RequestBody GoogleAuthRequest request) {
        return authService.loginWithGoogle(request);
    }

    @PostMapping("/forgot-password")
    public ForgotPasswordResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return authService.forgotPassword(request);
    }

    @PostMapping("/reset-password")
    public AuthResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }

    @GetMapping("/me")
    public UserProfileDto me(@AuthenticationPrincipal AuthenticatedUser principal) {
        return authService.getProfile(principal);
    }

    @PutMapping("/profile")
    public UserProfileDto updateProfile(@Valid @RequestBody UpdateProfileRequest request,
                                        @AuthenticationPrincipal AuthenticatedUser principal) {
        return authService.updateProfile(principal, request);
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                              @AuthenticationPrincipal AuthenticatedUser principal) {
        authService.changePassword(principal, request);
        return Map.of("status", "updated");
    }

    @PostMapping("/claim-guest")
    public Map<String, Integer> claimGuestLinks(@RequestBody(required = false) ClaimGuestRequest request,
                                                @AuthenticationPrincipal AuthenticatedUser principal) {
        List<String> slugs = request != null && request.slugs() != null ? request.slugs() : List.of();
        int claimed = authService.claimGuestLinks(principal, slugs);
        return Map.of("claimed", claimed);
    }
}
