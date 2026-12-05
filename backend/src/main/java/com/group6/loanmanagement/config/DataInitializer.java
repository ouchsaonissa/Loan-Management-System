package com.group6.loanmanagement.config;

import com.group6.loanmanagement.entity.Role;
import com.group6.loanmanagement.entity.User;
import com.group6.loanmanagement.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String username;
    private final String password;

    public DataInitializer(
            UserRepository users,
            PasswordEncoder encoder,
            @Value("${app.bootstrap.admin-username:}") String username,
            @Value("${app.bootstrap.admin-password:}") String password) {
        this.users = users;
        this.encoder = encoder;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(String... args) {
        User demoAdmin =
                users.findByUsername("admin")
                        .filter(
                                user ->
                                        user.getRole() == Role.ADMIN
                                                && encoder.matches("admin123", user.getPassword()))
                        .orElse(null);
        if (demoAdmin != null) {
            if (!username.equals("admin") || password.length() < 12) {
                throw new IllegalStateException(
                        "The legacy demo admin password must be rotated. Set ADMIN_USERNAME=admin"
                            + " and a new ADMIN_PASSWORD of at least 12 characters.");
            }
            demoAdmin.setPassword(encoder.encode(password));
            users.save(demoAdmin);
            return;
        }
        if (username.isBlank() && password.isBlank()) return;
        if (username.isBlank() || password.length() < 12) {
            throw new IllegalStateException(
                    "Set both ADMIN_USERNAME and ADMIN_PASSWORD (at least 12 characters)");
        }
        User existing = users.findByUsername(username).orElse(null);
        if (existing != null) {
            if (existing.getRole() != Role.ADMIN) {
                throw new IllegalStateException(
                        "ADMIN_USERNAME belongs to a non-admin account. Choose another username.");
            }
            return;
        }
        User admin = new User();
        admin.setUsername(username);
        admin.setPassword(encoder.encode(password));
        admin.setFullName("System Administrator");
        admin.setRole(Role.ADMIN);
        users.save(admin);
    }
}
