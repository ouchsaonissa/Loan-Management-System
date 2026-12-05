package com.group6.loanmanagement;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.group6.loanmanagement.config.DataInitializer;
import com.group6.loanmanagement.entity.Role;
import com.group6.loanmanagement.entity.User;
import com.group6.loanmanagement.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

class DataInitializerTests {
    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);

    private User existing(String username, Role role) {
        User user = new User();
        user.setUsername(username);
        user.setRole(role);
        user.setPassword("existing-hash");
        when(users.findByUsername(username)).thenReturn(Optional.of(user));
        return user;
    }

    @Test
    void legacyDemoPasswordBlocksStartupWithoutRotationCredentials() {
        existing("admin", Role.ADMIN);
        when(encoder.matches("admin123", "existing-hash")).thenReturn(true);
        assertThrows(
                IllegalStateException.class,
                () -> new DataInitializer(users, encoder, "", "").run());
        verify(users, never()).save(any());
    }

    @Test
    void legacyDemoPasswordIsRotatedToProvidedStrongPassword() {
        User user = existing("admin", Role.ADMIN);
        when(encoder.matches("admin123", "existing-hash")).thenReturn(true);
        when(encoder.encode("new-admin-password-123")).thenReturn("new-hash");
        new DataInitializer(users, encoder, "admin", "new-admin-password-123").run();
        assertEquals("new-hash", user.getPassword());
        verify(users).save(user);
    }

    @Test
    void secureExistingPasswordIsPreserved() {
        User user = existing("admin", Role.ADMIN);
        new DataInitializer(users, encoder, "admin", "new-admin-password-123").run();
        assertEquals("existing-hash", user.getPassword());
        verify(users, never()).save(any());
    }

    @Test
    void bootstrapCannotPromoteExistingCustomer() {
        existing("customer", Role.CUSTOMER);
        assertThrows(
                IllegalStateException.class,
                () ->
                        new DataInitializer(users, encoder, "customer", "new-admin-password-123")
                                .run());
        verify(users, never()).save(any());
    }
}
