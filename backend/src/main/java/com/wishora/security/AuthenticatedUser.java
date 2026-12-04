package com.wishora.security;

import java.security.Principal;

public record AuthenticatedUser(Long userId, String email, String name, String role) implements Principal {
    @Override
    public String getName() {
        return email;
    }
}
