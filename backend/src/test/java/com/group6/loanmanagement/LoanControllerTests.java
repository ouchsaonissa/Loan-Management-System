package com.group6.loanmanagement;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;

import java.util.Map;

class LoanControllerTests extends ApiTestSupport {
    @Test
    void customerCanOnlyListOwnLoansAndCannotChooseAnotherOwner() throws Exception {
        var alice = customer();
        var bob = customer();
        var aliceLoan = loan(alice);
        loan(bob);
        var own = json(send(get("/api/loans/me"), token(alice), null).andExpect(status().isOk()));
        assertEquals(1, own.size());
        assertEquals(aliceLoan.get("id"), own.get(0).get("id"));
        send(
                        post("/api/loans/me"),
                        token(alice),
                        loanBody(bob.get("customerId").asText(), "200.00", 12))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerId").value(alice.get("customerId").asText()));
        for (String endpoint :
                new String[] {
                    "/api/loans",
                    "/api/loans/" + aliceLoan.get("id").asText(),
                    "/api/loans/customer/" + bob.get("customerId").asText()
                }) send(get(endpoint), token(alice), null).andExpect(status().isForbidden());
    }

    @Test
    void customerCannotApproveRejectDeleteOrEditLoans() throws Exception {
        var session = customer();
        String id = loan(session).get("id").asText();
        String token = token(session);
        send(put("/api/loans/" + id + "/approve"), token, null).andExpect(status().isForbidden());
        send(put("/api/loans/" + id + "/reject"), token, null).andExpect(status().isForbidden());
        send(delete("/api/loans/" + id), token, null).andExpect(status().isForbidden());
        send(
                        put("/api/loans/" + id),
                        token,
                        loanBody(session.get("customerId").asText(), "500.00", 12))
                .andExpect(status().isForbidden());
        send(post("/api/loans"), token, loanBody(session.get("customerId").asText(), "500.00", 12))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejectsLoanWithNonPositiveTermAndInvalidAmounts() throws Exception {
        var session = customer();
        for (int term : new int[] {0, -1, 601})
            send(
                            post("/api/loans/me"),
                            token(session),
                            Map.of("amount", "1500.00", "termMonths", term))
                    .andExpect(status().isBadRequest());
        for (String amount : new String[] {"0", "-1", "1.001", "10000000000"})
            send(post("/api/loans/me"), token(session), Map.of("amount", amount, "termMonths", 12))
                    .andExpect(status().isBadRequest());
    }

    @Test
    void adminCanEditPendingLoansButCannotChangeOwnerOrApprovedHistory() throws Exception {
        var session = customer();
        String id = loan(session).get("id").asText();
        String admin = admin();
        String customerId = session.get("customerId").asText();
        send(put("/api/loans/" + id), admin, loanBody(customerId, "1200.00", 24))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.termMonths").value(24));
        send(
                        put("/api/loans/" + id),
                        admin,
                        loanBody(customer().get("customerId").asText(), "1200.00", 24))
                .andExpect(status().isBadRequest());
        send(put("/api/loans/" + id + "/approve"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
        send(put("/api/loans/" + id), admin, loanBody(customerId, "1200.00", 24))
                .andExpect(status().isConflict());
        send(delete("/api/loans/" + id), admin, null).andExpect(status().isConflict());
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isConflict());
        send(put("/api/loans/" + id + "/reject"), admin, null).andExpect(status().isConflict());
    }

    @Test
    void adminCanRejectPendingLoanAndInvalidTransitionsAreRejected() throws Exception {
        String id = loan(customer()).get("id").asText();
        String admin = admin();
        send(put("/api/loans/" + id + "/reject"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));
        send(put("/api/loans/" + id + "/reject"), admin, null).andExpect(status().isConflict());
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isConflict());
        send(delete("/api/loans/" + id), admin, null).andExpect(status().isNoContent());
    }

    @Test
    void missingLoansAndCustomerIdsReturnNotFound() throws Exception {
        String admin = admin();
        String missing = unique();
        send(put("/api/loans/" + missing + "/approve"), admin, null)
                .andExpect(status().isNotFound());
        send(put("/api/loans/" + missing + "/reject"), admin, null)
                .andExpect(status().isNotFound());
        send(post("/api/loans"), admin, loanBody(unique(), "1500.00", 12))
                .andExpect(status().isNotFound());
    }
}
