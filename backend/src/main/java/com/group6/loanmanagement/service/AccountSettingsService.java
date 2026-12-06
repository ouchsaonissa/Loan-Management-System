package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.PasswordChangeRequest;
import com.group6.loanmanagement.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@Service
public class AccountSettingsService {
    private final UserRepository users;
    private final RefreshTokenRepository tokens;
    private final PasswordEncoder encoder;

    public AccountSettingsService(
            UserRepository users, RefreshTokenRepository tokens, PasswordEncoder encoder) {
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
    }

    @Transactional
    public void changePassword(String username, PasswordChangeRequest request) {
        var user =
                users.findLockedByUsername(username)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (request.currentPassword().getBytes(StandardCharsets.UTF_8).length > 72
                || !encoder.matches(request.currentPassword(), user.getPassword()))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Current password is incorrect");
        if (request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "New password must not exceed 72 UTF-8 bytes");
        if (encoder.matches(request.newPassword(), user.getPassword()))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a different password");
        user.setPassword(encoder.encode(request.newPassword()));
        user.setCredentialVersion(user.getCredentialVersion() + 1);
        tokens.deleteByUser(user);
    }
}
