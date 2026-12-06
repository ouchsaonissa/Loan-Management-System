package com.group6.loanmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;

class CustomerControllerTests extends ApiTestSupport {
    @Test
    void customerNameChangesAreReflectedInTheLinkedAccount() throws Exception {
        var body = registration();
        var session =
                json(send(post("/api/auth/register"), null, body).andExpect(status().isCreated()));
        body.put("fullName", "Updated Account Name");
        send(put("/api/customers/" + session.get("customerId").asText()), admin(), body)
                .andExpect(status().isOk());
        send(
                        post("/api/auth/login"),
                        null,
                        java.util.Map.of(
                                "username", body.get("username"), "password", body.get("password")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Account Name"));
    }

    @Test
    void customersRequireAdminAndAuthentication() throws Exception {
        send(get("/api/customers"), null, null).andExpect(status().isUnauthorized());
        String customerToken = token(customer());
        send(get("/api/customers"), customerToken, null).andExpect(status().isForbidden());
        send(post("/api/customers"), customerToken, customerBody())
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanCreateReadUpdateAndDeleteUnlinkedCustomer() throws Exception {
        String admin = admin();
        var body = customerBody();
        String id =
                json(send(post("/api/customers"), admin, body).andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        send(get("/api/customers/" + id), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Review Customer"));
        body.put("fullName", "Updated Customer");
        send(put("/api/customers/" + id), admin, body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Customer"));
        send(delete("/api/customers/" + id), admin, null).andExpect(status().isNoContent());
        send(get("/api/customers/" + id), admin, null).andExpect(status().isNotFound());
    }

    @Test
    void customerWithLoanHistoryCannotBeDeleted() throws Exception {
        String admin = admin();
        String id =
                json(send(post("/api/customers"), admin, customerBody())
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        String loanId =
                json(send(post("/api/loans"), admin, loanBody(id, "1500.00", 12))
                                .andExpect(status().isCreated()))
                        .get("id")
                        .asText();
        send(delete("/api/customers/" + id), admin, null).andExpect(status().isConflict());
        send(delete("/api/loans/" + loanId), admin, null).andExpect(status().isNoContent());
        send(delete("/api/customers/" + id), admin, null).andExpect(status().isNoContent());
    }

    @Test
    void registeredCustomerAccountCannotBeDeleted() throws Exception {
        var session = customer();
        send(delete("/api/customers/" + session.get("customerId").asText()), admin(), null)
                .andExpect(status().isConflict());
    }
}
