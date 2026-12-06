package com.group6.loanmanagement;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.*;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class ApiTestSupport {
    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper mapper;

    protected String unique() {
        return UUID.randomUUID().toString();
    }

    protected ResultActions send(MockHttpServletRequestBuilder request, String token, Object body)
            throws Exception {
        // Existing workflow fixtures supply a valid correction reason by default.
        // Validation tests use mvc directly when intentionally omitting it.
        var fixtureRequest =
                request.buildRequest(new org.springframework.mock.web.MockServletContext());
        if (fixtureRequest.getRequestURI().startsWith("/api/payments/")
                && java.util.Set.of("PUT", "DELETE").contains(fixtureRequest.getMethod()))
            request.param("reason", "Correcting test payment record");
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null)
            request.contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(body));
        return mvc.perform(request);
    }

    protected JsonNode json(ResultActions result) throws Exception {
        return mapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    protected Map<String, Object> customerBody() {
        return new LinkedHashMap<>(
                Map.of(
                        "fullName",
                        "Review Customer",
                        "gender",
                        "Female",
                        "email",
                        unique() + "@example.com",
                        "phoneNumber",
                        "012345678",
                        "address",
                        "Phnom Penh",
                        "job",
                        "Teacher",
                        "monthlyIncome",
                        "700.50"));
    }

    protected Map<String, Object> registration() {
        var body = customerBody();
        body.put("username", "user-" + unique());
        body.put("password", "customer-password-123");
        return body;
    }

    protected JsonNode customer() throws Exception {
        return json(
                send(post("/api/auth/register"), null, registration())
                        .andExpect(status().isCreated()));
    }

    protected String admin() throws Exception {
        return json(send(
                                post("/api/auth/login"),
                                null,
                                Map.of(
                                        "username",
                                        "test-admin",
                                        "password",
                                        "test-admin-password-123"))
                        .andExpect(status().isOk()))
                .get("accessToken")
                .asText();
    }

    protected String token(JsonNode session) {
        return session.get("accessToken").asText();
    }

    protected Map<String, Object> loanBody(String customerId, Object amount, int term) {
        return Map.of("customerId", customerId, "amount", amount, "termMonths", term);
    }

    protected JsonNode loan(JsonNode session) throws Exception {
        return json(
                send(
                                post("/api/loans/me"),
                                token(session),
                                Map.of("amount", "1500.00", "termMonths", 12))
                        .andExpect(status().isCreated()));
    }

    protected JsonNode approvedLoan() throws Exception {
        JsonNode loan = loan(customer());
        send(put("/api/loans/" + loan.get("id").asText() + "/approve"), admin(), null)
                .andExpect(status().isOk());
        return loan;
    }
}
