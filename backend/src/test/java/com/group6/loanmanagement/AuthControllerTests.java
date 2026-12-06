package com.group6.loanmanagement;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;

import java.util.Map;

class AuthControllerTests extends ApiTestSupport {
    @Test
    void longPasswordsAreRejectedWithoutServerErrorsAndBoundaryPasswordsStillWork()
            throws Exception {
        for (String password : new String[] {"x".repeat(73), "\u1780".repeat(25)}) {
            var body = registration();
            body.put("password", password);
            send(post("/api/auth/register"), null, body).andExpect(status().isBadRequest());
            send(
                            post("/api/auth/login"),
                            null,
                            Map.of("username", "test-admin", "password", password))
                    .andExpect(status().isUnauthorized());
        }
        var body = registration();
        body.put("password", "x".repeat(72));
        send(post("/api/auth/register"), null, body).andExpect(status().isCreated());
        send(
                        post("/api/auth/login"),
                        null,
                        Map.of("username", body.get("username"), "password", body.get("password")))
                .andExpect(status().isOk());
    }

    @Test
    void registerCreatesLinkedCustomerAndLoginReturnsSameProfile() throws Exception {
        var body = registration();
        var session =
                json(send(post("/api/auth/register"), null, body).andExpect(status().isCreated()));
        assertEquals("CUSTOMER", session.get("role").asText());
        assertFalse(session.get("customerId").asText().isBlank());
        send(
                        post("/api/auth/login"),
                        null,
                        Map.of("username", body.get("username"), "password", body.get("password")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId").value(session.get("customerId").asText()));
        send(get("/api/customers/" + session.get("customerId").asText()), admin(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(body.get("email")))
                .andExpect(jsonPath("$.monthlyIncome").value(700.50));
    }

    @Test
    void privilegedPublicRegistrationIsRejected() throws Exception {
        for (String role : new String[] {"ADMIN", "STAFF"}) {
            var body = registration();
            body.put("role", role);
            send(post("/api/auth/register"), null, body).andExpect(status().isBadRequest());
            send(
                            post("/api/auth/login"),
                            null,
                            Map.of(
                                    "username",
                                    body.get("username"),
                                    "password",
                                    body.get("password")))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void missingCustomerFieldsAndDuplicateRegistrationAreRejected() throws Exception {
        send(
                        post("/api/auth/register"),
                        null,
                        Map.of(
                                "username",
                                unique(),
                                "password",
                                "secret123",
                                "fullName",
                                "Missing Fields"))
                .andExpect(status().isBadRequest());
        var body = registration();
        send(post("/api/auth/register"), null, body).andExpect(status().isCreated());
        send(post("/api/auth/register"), null, body).andExpect(status().isConflict());
        body.put("username", unique());
        send(post("/api/auth/register"), null, body).andExpect(status().isConflict());
    }

    @Test
    void refreshRotatesOnceAndLogoutRevokesRefreshToken() throws Exception {
        var session = customer();
        String old = session.get("refreshToken").asText();
        var rotated =
                json(
                        send(post("/api/auth/refresh"), null, Map.of("refreshToken", old))
                                .andExpect(status().isOk()));
        assertNotEquals(old, rotated.get("refreshToken").asText());
        send(post("/api/auth/refresh"), null, Map.of("refreshToken", old))
                .andExpect(status().isUnauthorized());
        var body = Map.of("refreshToken", rotated.get("refreshToken").asText());
        send(post("/api/auth/logout"), null, body).andExpect(status().isNoContent());
        send(post("/api/auth/refresh"), null, body).andExpect(status().isUnauthorized());
        send(post("/api/auth/logout"), null, body).andExpect(status().isNoContent());
    }

    @Test
    void invalidAndExpiredTokensAreUnauthorized() throws Exception {
        send(get("/api/loans/me"), "invalid-token", null).andExpect(status().isUnauthorized());
        String expired =
                io.jsonwebtoken.Jwts.builder()
                        .setSubject("test-admin")
                        .setExpiration(new java.util.Date(0))
                        .signWith(
                                io.jsonwebtoken.security.Keys.hmacShaKeyFor(
                                        "test-secret-key-for-jwt-authentication-that-is-long-enough"
                                                .getBytes(java.nio.charset.StandardCharsets.UTF_8)))
                        .compact();
        send(get("/api/loans"), expired, null).andExpect(status().isUnauthorized());
        send(
                        post("/api/auth/login"),
                        null,
                        Map.of("username", "test-admin", "password", "incorrect"))
                .andExpect(status().isUnauthorized());
    }
}
