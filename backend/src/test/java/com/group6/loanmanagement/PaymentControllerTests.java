package com.group6.loanmanagement;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import java.util.concurrent.*;

class PaymentControllerTests extends ApiTestSupport {
    private Map<String, Object> payment(String loanId, String amount, String status) {
        return Map.of(
                "loanId", loanId, "amount", amount, "paymentDate", "2026-01-01", "status", status);
    }

    @Test
    void paymentCorrectionsRecalculateBalanceAndLoanCompletion() throws Exception {
        String id = approvedLoan().get("id").asText();
        String admin = admin();
        var first =
                json(
                        send(post("/api/payments"), admin, payment(id, "500.00", "PAID"))
                                .andExpect(status().isCreated()));
        String paymentId = first.get("id").asText();
        send(get("/api/payments/" + paymentId), admin, null).andExpect(status().isOk());
        send(post("/api/payments"), admin, payment(id, "100.00", "UNPAID"))
                .andExpect(status().isCreated());
        send(post("/api/payments"), admin, payment(id, "100.00", "LATE"))
                .andExpect(status().isCreated());
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paid").value(500))
                .andExpect(jsonPath("$.outstanding").value(1000));
        String second =
                json(send(post("/api/payments"), admin, payment(id, "1000.00", "PAID"))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        send(get("/api/loans/" + id), admin, null)
                .andExpect(jsonPath("$.status").value("COMPLETED"));
        send(post("/api/payments"), admin, payment(id, "0.01", "PAID"))
                .andExpect(status().isConflict());
        send(put("/api/payments/" + paymentId), admin, payment(id, "400.00", "PAID"))
                .andExpect(status().isOk());
        send(get("/api/loans/" + id), admin, null)
                .andExpect(jsonPath("$.status").value("APPROVED"));
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(jsonPath("$.outstanding").value(100));
        send(delete("/api/payments/" + second), admin, null).andExpect(status().isNoContent());
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(jsonPath("$.paid").value(400))
                .andExpect(jsonPath("$.outstanding").value(1100));
        send(get("/api/payments/" + second), admin, null).andExpect(status().isNotFound());
    }

    @Test
    void pendingLoansInvalidAmountsAndFuturePaidDatesAreRejected() throws Exception {
        String admin = admin();
        String pending = loan(customer()).get("id").asText();
        send(post("/api/payments"), admin, payment(pending, "100.00", "PAID"))
                .andExpect(status().isConflict());
        String approved = approvedLoan().get("id").asText();
        for (String amount : new String[] {"0", "-1", "0.001"})
            send(post("/api/payments"), admin, payment(approved, amount, "PAID"))
                    .andExpect(status().isBadRequest());
        var future = new HashMap<>(payment(approved, "100.00", "PAID"));
        future.put("paymentDate", LocalDate.now(ZoneOffset.UTC).plusDays(1).toString());
        send(post("/api/payments"), admin, future).andExpect(status().isBadRequest());
        send(post("/api/payments"), admin, payment(approved, "1500.01", "PAID"))
                .andExpect(status().isConflict());
    }

    @Test
    void customerCannotReadOrWritePayments() throws Exception {
        String token = token(customer());
        String id = unique();
        send(get("/api/payments"), token, null).andExpect(status().isForbidden());
        send(get("/api/payments/balance/" + id), token, null).andExpect(status().isForbidden());
        send(post("/api/payments"), token, payment(id, "100.00", "PAID"))
                .andExpect(status().isForbidden());
        send(put("/api/payments/" + id), token, payment(id, "100.00", "PAID"))
                .andExpect(status().isForbidden());
        send(delete("/api/payments/" + id), token, null).andExpect(status().isForbidden());
    }

    @Test
    void paymentCannotBeMovedAndOverpaymentUpdateRollsBack() throws Exception {
        String admin = admin();
        String loan = approvedLoan().get("id").asText();
        String other = approvedLoan().get("id").asText();
        String id =
                json(send(post("/api/payments"), admin, payment(loan, "500.00", "PAID"))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        send(post("/api/payments"), admin, payment(loan, "900.00", "PAID"))
                .andExpect(status().isCreated());
        send(put("/api/payments/" + id), admin, payment(other, "500.00", "PAID"))
                .andExpect(status().isBadRequest());
        send(put("/api/payments/" + id), admin, payment(loan, "700.00", "PAID"))
                .andExpect(status().isConflict());
        send(get("/api/payments/" + id), admin, null).andExpect(jsonPath("$.amount").value(500));
        send(get("/api/payments/balance/" + loan), admin, null)
                .andExpect(jsonPath("$.paid").value(1400));
    }

    @Test
    void concurrentPaymentsCannotOverpayLoan() throws Exception {
        String id = approvedLoan().get("id").asText();
        String admin = admin();
        try (var pool = Executors.newFixedThreadPool(2)) {
            var start = new CountDownLatch(1);
            Callable<Integer> pay =
                    () -> {
                        start.await();
                        return send(post("/api/payments"), admin, payment(id, "1000.00", "PAID"))
                                .andReturn()
                                .getResponse()
                                .getStatus();
                    };
            var a = pool.submit(pay);
            var b = pool.submit(pay);
            start.countDown();
            var statuses =
                    new ArrayList<>(
                            List.of(a.get(15, TimeUnit.SECONDS), b.get(15, TimeUnit.SECONDS)));
            Collections.sort(statuses);
            assertEquals(List.of(201, 409), statuses);
        }
        send(get("/api/payments/balance/" + id), admin, null)
                .andExpect(jsonPath("$.paid").value(1000));
    }

    @Test
    void concurrentCorrectionsCannotOverpayLoan() throws Exception {
        String loanId = approvedLoan().get("id").asText();
        String admin = admin();
        String first =
                json(send(post("/api/payments"), admin, payment(loanId, "600.00", "PAID"))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        String second =
                json(send(post("/api/payments"), admin, payment(loanId, "600.00", "PAID"))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        try (var pool = Executors.newFixedThreadPool(2)) {
            var start = new CountDownLatch(1);
            var futures = new ArrayList<Future<Integer>>();
            for (String id : List.of(first, second)) {
                futures.add(
                        pool.submit(
                                () -> {
                                    start.await();
                                    return send(
                                                    put("/api/payments/" + id),
                                                    admin,
                                                    payment(loanId, "800.00", "PAID"))
                                            .andReturn()
                                            .getResponse()
                                            .getStatus();
                                }));
            }
            start.countDown();
            var statuses = new ArrayList<Integer>();
            for (var future : futures) statuses.add(future.get(15, TimeUnit.SECONDS));
            Collections.sort(statuses);
            assertEquals(List.of(200, 409), statuses);
        }
        send(get("/api/payments/balance/" + loanId), admin, null)
                .andExpect(jsonPath("$.paid").value(1400));
    }
}
