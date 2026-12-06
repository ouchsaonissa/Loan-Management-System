package com.group6.loanmanagement;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.group6.loanmanagement.repository.LoanRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

class FeatureWorkflowTests extends ApiTestSupport {
    @Autowired LoanRepository loans;

    private Map<String, Object> payment(String id, String amount) {
        return Map.of(
                "loanId", id, "amount", amount, "paymentDate", "2026-01-01", "status", "PAID");
    }

    @Test
    void customerHistoryIsOwnedAndPrivateNotesStayPrivate() throws Exception {
        var alice = customer();
        var bob = customer();
        var id = loan(alice).get("id").asText();
        var admin = admin();
        send(
                        put("/api/loans/" + id + "/approve"),
                        admin,
                        Map.of(
                                "reason",
                                "Income verified",
                                "privateNotes",
                                "Private risk assessment"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decisionReason").value("Income verified"));
        send(post("/api/payments"), admin, payment(id, "100.25")).andExpect(status().isCreated());
        var response =
                send(get("/api/loans/me/" + id + "/details"), token(alice), null)
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.paid").value(100.25))
                        .andExpect(jsonPath("$.outstanding").value(1399.75))
                        .andExpect(jsonPath("$.payments.length()").value(1))
                        .andExpect(jsonPath("$.decisions[0].reason").value("Income verified"));
        assertFalse(
                response.andReturn()
                        .getResponse()
                        .getContentAsString()
                        .contains("Private risk assessment"));
        send(get("/api/loans/me/" + id + "/details"), token(bob), null)
                .andExpect(status().isNotFound());
        send(get("/api/loans/" + id + "/details"), token(alice), null)
                .andExpect(status().isForbidden());
        send(get("/api/audit/" + id), token(alice), null).andExpect(status().isForbidden());
        send(get("/api/audit/" + id), admin, null)
                .andExpect(jsonPath("$[0].actor").value("test-admin"))
                .andExpect(jsonPath("$[0].privateNotes").value("Private risk assessment"));
    }

    @Test
    void schedulesRoundExactlyAllocateOldestFirstAndCalculateOverdue() throws Exception {
        var session = customer();
        var admin = admin();
        var id =
                json(send(
                                        post("/api/loans/me"),
                                        token(session),
                                        Map.of("amount", "100.00", "termMonths", 3))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
        var approved = loans.findById(UUID.fromString(id)).orElseThrow();
        assertEquals(LocalDate.now(ZoneOffset.UTC).plusMonths(1), approved.getFirstDueDate());
        approved.setFirstDueDate(LocalDate.now(ZoneOffset.UTC).minusMonths(2));
        loans.saveAndFlush(approved);
        send(post("/api/payments"), admin, payment(id, "40.00")).andExpect(status().isCreated());
        var data =
                json(
                        send(get("/api/loans/me/" + id + "/details"), token(session), null)
                                .andExpect(status().isOk()));
        assertEquals(
                new BigDecimal("100.00"),
                new BigDecimal(data.get("schedule").get(0).get("amount").asText())
                        .add(new BigDecimal(data.get("schedule").get(1).get("amount").asText()))
                        .add(new BigDecimal(data.get("schedule").get(2).get("amount").asText())));
        assertEquals("PAID", data.get("schedule").get(0).get("status").asText());
        assertEquals("OVERDUE", data.get("schedule").get(1).get("status").asText());
        assertEquals(26.66, data.get("overdue").asDouble(), 0.001);
        assertEquals(33.34, data.get("schedule").get(2).get("amount").asDouble(), 0.001);
        send(
                        put("/api/loans/" + id + "/schedule"),
                        admin,
                        Map.of("firstDueDate", LocalDate.now(ZoneOffset.UTC)))
                .andExpect(status().isConflict());
    }

    @Test
    void legacySchedulesNeedAnExplicitDateAndCustomersCannotSetIt() throws Exception {
        var session = customer();
        var admin = admin();
        var id = loan(session).get("id").asText();
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
        var legacy = loans.findById(UUID.fromString(id)).orElseThrow();
        legacy.setFirstDueDate(null);
        loans.saveAndFlush(legacy);
        send(get("/api/loans/me/" + id + "/details"), token(session), null)
                .andExpect(jsonPath("$.scheduleAvailable").value(false));
        var date = Map.of("firstDueDate", LocalDate.now(ZoneOffset.UTC).plusDays(1));
        send(put("/api/loans/" + id + "/schedule"), token(session), date)
                .andExpect(status().isForbidden());
        send(put("/api/loans/" + id + "/schedule"), admin, date).andExpect(status().isNoContent());
        send(get("/api/loans/me/" + id + "/details"), token(session), null)
                .andExpect(jsonPath("$.schedule.length()").value(12));
    }

    @Test
    void paymentRetriesReturnOriginalReceiptEvenAfterDeletionAndKeepAudit() throws Exception {
        var admin = admin();
        var id = approvedLoan().get("id").asText();
        var key = unique();
        var body = payment(id, "123.45");
        var original =
                json(
                        send(post("/api/payments").header("Idempotency-Key", key), admin, body)
                                .andExpect(status().isCreated()));
        var repeat =
                json(
                        send(post("/api/payments").header("Idempotency-Key", key), admin, body)
                                .andExpect(status().isCreated()));
        assertEquals(original, repeat);
        send(post("/api/payments").header("Idempotency-Key", key), admin, payment(id, "124.45"))
                .andExpect(status().isConflict());
        String paymentId = original.get("id").asText();
        // Missing correction reasons must be rejected by the API, not just the form.
        mvc.perform(
                        put("/api/payments/" + paymentId)
                                .header("Authorization", "Bearer " + admin)
                                .contentType("application/json")
                                .content(mapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest());
        send(put("/api/payments/" + paymentId), admin, payment(id, "120.00"))
                .andExpect(status().isOk());
        send(delete("/api/payments/" + paymentId), admin, null).andExpect(status().isNoContent());
        send(post("/api/payments").header("Idempotency-Key", key), admin, body)
                .andExpect(jsonPath("$.id").value(paymentId));
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(jsonPath("$.paid").value(0));
        var history =
                json(send(get("/api/audit/" + paymentId), admin, null).andExpect(status().isOk()));
        assertEquals(3, history.size());
        assertEquals("PAYMENT_DELETED", history.get(2).get("kind").asText());
        assertTrue(history.get(1).get("beforeValue").asText().contains("123.45"));
        assertTrue(history.get(2).get("beforeValue").asText().contains("120.00"));
    }

    @Test
    void concurrentRetriesCreateOnlyOnePayment() throws Exception {
        var admin = admin();
        var id = approvedLoan().get("id").asText();
        var key = unique();
        var pool = Executors.newFixedThreadPool(2);
        try {
            var start = new CountDownLatch(1);
            Callable<String> call =
                    () -> {
                        start.await();
                        return json(send(
                                                post("/api/payments")
                                                        .header("Idempotency-Key", key),
                                                admin,
                                                payment(id, "500.00"))
                                        .andExpect(status().isCreated()))
                                .get("id")
                                .asText();
                    };
            var first = pool.submit(call);
            var second = pool.submit(call);
            start.countDown();
            assertEquals(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS));
        } finally {
            pool.shutdownNow();
        }
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(jsonPath("$.paid").value(500));
    }

    @Test
    void oneRequestKeyCannotCreditTwoDifferentLoansConcurrently() throws Exception {
        var admin = admin();
        var firstId = approvedLoan().get("id").asText();
        var secondId = approvedLoan().get("id").asText();
        var key = unique();
        var pool = Executors.newFixedThreadPool(2);
        var start = new CountDownLatch(1);
        try {
            var futures = new ArrayList<Future<Integer>>();
            for (String id : List.of(firstId, secondId))
                futures.add(
                        pool.submit(
                                () -> {
                                    start.await();
                                    return send(
                                                    post("/api/payments")
                                                            .header("Idempotency-Key", key),
                                                    admin,
                                                    payment(id, "25.00"))
                                            .andReturn()
                                            .getResponse()
                                            .getStatus();
                                }));
            start.countDown();
            var codes = new ArrayList<Integer>();
            for (var future : futures) codes.add(future.get(20, TimeUnit.SECONDS));
            Collections.sort(codes);
            assertEquals(List.of(201, 409), codes);
            double paid = 0;
            for (String id : List.of(firstId, secondId))
                paid +=
                        json(send(get("/api/payments/balance/" + id), admin, null))
                                .get("paid")
                                .asDouble();
            assertEquals(25.0, paid);
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void customerCanUpdateOnlyOwnProfileAndPasswordChangeRevokesEverySession() throws Exception {
        var registration = registration();
        var session =
                json(
                        send(post("/api/auth/register"), null, registration)
                                .andExpect(status().isCreated()));
        var other = customer();
        var profile = customerBody();
        profile.put("fullName", "Updated Customer");
        send(put("/api/account/profile"), token(session), profile)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Customer"));
        send(get("/api/account/profile"), token(other), null)
                .andExpect(jsonPath("$.fullName").value("Review Customer"));
        send(
                        put("/api/account/password"),
                        token(session),
                        Map.of("currentPassword", "incorrect", "newPassword", "new-password-123"))
                .andExpect(status().isBadRequest());
        var second =
                json(
                        send(
                                        post("/api/auth/login"),
                                        null,
                                        Map.of(
                                                "username",
                                                registration.get("username"),
                                                "password",
                                                registration.get("password")))
                                .andExpect(status().isOk()));
        send(
                        put("/api/account/password"),
                        token(session),
                        Map.of(
                                "currentPassword",
                                registration.get("password"),
                                "newPassword",
                                "new-password-123"))
                .andExpect(status().isNoContent());
        for (var old : List.of(session, second)) {
            send(get("/api/loans/me"), token(old), null).andExpect(status().isUnauthorized());
            send(
                            post("/api/auth/refresh"),
                            null,
                            Map.of("refreshToken", old.get("refreshToken").asText()))
                    .andExpect(status().isUnauthorized());
        }
        send(
                        post("/api/auth/login"),
                        null,
                        Map.of(
                                "username",
                                registration.get("username"),
                                "password",
                                registration.get("password")))
                .andExpect(status().isUnauthorized());
        send(
                        post("/api/auth/login"),
                        null,
                        Map.of(
                                "username",
                                registration.get("username"),
                                "password",
                                "new-password-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Customer"));
        send(get("/api/loans/me"), token(other), null).andExpect(status().isOk());
    }

    @Test
    void reportsFilterInclusiveDatesAndStatusAndEscapeCsvFormulaCells() throws Exception {
        var session = customer();
        var admin = admin();
        var profile = customerBody();
        profile.put("fullName", "=SUM(1+1)");
        send(put("/api/account/profile"), token(session), profile).andExpect(status().isOk());
        var id = loan(session).get("id").asText();
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
        var body = new HashMap<>(payment(id, "12.34"));
        body.put("paymentDate", "2020-03-07");
        send(post("/api/payments"), admin, body).andExpect(status().isCreated());
        String url = "/api/reports/payments?from=2020-03-07&to=2020-03-07&status=PAID";
        send(get(url), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(1))
                .andExpect(jsonPath("$.paidAmount").value(12.34));
        var csv =
                send(
                                get(
                                        "/api/reports/payments/csv?from=2020-03-07&to=2020-03-07&status=PAID"),
                                admin,
                                null)
                        .andExpect(status().isOk())
                        .andReturn()
                        .getResponse()
                        .getContentAsString();
        assertTrue(csv.contains("\"'=SUM(1+1)\""));
        assertTrue(csv.contains("12.34"));
        send(get(url.replace("PAID", "UNPAID")), admin, null)
                .andExpect(jsonPath("$.count").value(0));
        send(get(url.replace("to=2020-03-07", "to=2020-03-06")), admin, null)
                .andExpect(status().isBadRequest());
        send(get(url.replace("PAID", "INVALID")), admin, null).andExpect(status().isBadRequest());
        send(get(url), token(session), null).andExpect(status().isForbidden());
        send(get("/api/reports/loans?from=2020-01-01&to=2099-01-01&status=APPROVED"), admin, null)
                .andExpect(status().isOk());
    }
}
