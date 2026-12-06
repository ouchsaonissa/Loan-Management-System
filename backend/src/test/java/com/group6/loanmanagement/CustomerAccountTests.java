package com.group6.loanmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import java.util.Map;

class CustomerAccountTests extends ApiTestSupport {
    @Test
    void approvalCreditsOnlyTheOwnerAndCannotCreditTwice() throws Exception {
        var alice = customer();
        var bob = customer();
        var id = loan(alice).get("id").asText();
        var rejected = loan(alice).get("id").asText();
        var admin = admin();
        balance(token(alice), "0.00", "0.00", "0.00");
        send(put("/api/loans/" + rejected + "/reject"), admin, null).andExpect(status().isOk());
        balance(token(alice), "0.00", "0.00", "0.00");
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isConflict());
        balance(token(alice), "1500.00", "0.00", "1500.00");
        balance(token(bob), "0.00", "0.00", "0.00");
        // A caller cannot select another customer through query parameters.
        send(get("/api/loans/me/account").param("customerId", alice.get("customerId").asText()), token(bob), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.accountBalance").value(0));
        send(get("/api/loans/me/account"), null, null).andExpect(status().isUnauthorized());
        send(get("/api/loans/me/account"), admin, null).andExpect(status().isForbidden());
        send(post("/api/loans/me/account"), token(alice), Map.of("accountBalance", "99999.00"))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void repaymentsAndCorrectionsChangeDebtButKeepDemoCredits() throws Exception {
        var session = customer();
        var admin = admin();
        var id = loan(session).get("id").asText();
        send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
        for (var status : new String[]{"UNPAID", "LATE"})
            send(post("/api/payments"), admin, payment(id, "100.00", status)).andExpect(status().isCreated());
        balance(token(session), "1500.00", "0.00", "1500.00");
        var paymentId = json(send(post("/api/payments"), admin, payment(id, "1500.00", "PAID"))
                .andExpect(status().isCreated())).get("id").asText();
        send(get("/api/loans/" + id), admin, null).andExpect(jsonPath("$.status").value("COMPLETED"));
        balance(token(session), "1500.00", "1500.00", "0.00");
        send(put("/api/payments/" + paymentId), admin, payment(id, "350.25", "PAID"))
                .andExpect(status().isOk());
        balance(token(session), "1500.00", "350.25", "1149.75");
        send(delete("/api/payments/" + paymentId), admin, null).andExpect(status().isNoContent());
        balance(token(session), "1500.00", "0.00", "1500.00");
    }

    @Test
    void multipleApprovalsSumExactlyWithoutDuplicatingLoansWithMultiplePayments() throws Exception {
        var session = customer();
        var admin = admin();
        for (String amount : new String[]{"100.15", "20.35"}) {
            var id = json(send(post("/api/loans/me"), token(session), Map.of("amount", amount, "termMonths", 12))
                    .andExpect(status().isCreated())).get("id").asText();
            send(put("/api/loans/" + id + "/approve"), admin, null).andExpect(status().isOk());
            send(post("/api/payments"), admin, payment(id, "1.01", "PAID")).andExpect(status().isCreated());
            send(post("/api/payments"), admin, payment(id, "2.02", "PAID")).andExpect(status().isCreated());
        }
        balance(token(session), "120.50", "6.06", "114.44");
    }

    private Map<String, String> payment(String loanId, String amount, String status) {
        return Map.of("loanId", loanId, "amount", amount, "status", status, "paymentDate", "2026-01-01");
    }

    private void balance(String token, String credit, String paid, String outstanding) throws Exception {
        send(get("/api/loans/me/account"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.accountBalance").value(Double.parseDouble(credit)))
                .andExpect(jsonPath("$.totalRepaid").value(Double.parseDouble(paid)))
                .andExpect(jsonPath("$.outstandingBalance").value(Double.parseDouble(outstanding)));
    }
}
