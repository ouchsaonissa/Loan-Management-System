package com.group6.loanmanagement.controller;

import com.group6.loanmanagement.dto.*;
import com.group6.loanmanagement.service.PaymentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    @GetMapping
    public List<PaymentResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public PaymentResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @GetMapping("/balance/{loanId}")
    public Map<String, BigDecimal> balance(@PathVariable UUID loanId) {
        return service.balance(loanId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse create(
            @Valid @RequestBody PaymentRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) UUID requestId) {
        return service.create(request, requestId);
    }

    @PutMapping("/{id}")
    public PaymentResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody PaymentRequest request,
            @RequestParam(required = false) String reason) {
        return service.update(id, request, reason);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id, @RequestParam(required = false) String reason) {
        service.delete(id, reason);
    }
}
