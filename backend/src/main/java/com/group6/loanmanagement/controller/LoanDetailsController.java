package com.group6.loanmanagement.controller;

import com.group6.loanmanagement.service.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/loans")
public class LoanDetailsController {
    private final LoanDetailsService details;
    private final CurrentCustomer customer;

    public LoanDetailsController(LoanDetailsService details, CurrentCustomer customer) {
        this.details = details;
        this.customer = customer;
    }

    @GetMapping("/me/{id}/details")
    public LoanDetailsService.Details own(@PathVariable UUID id, Principal principal) {
        return details.details(id, customer.idFor(principal.getName()));
    }

    @GetMapping("/{id}/details")
    public LoanDetailsService.Details admin(@PathVariable UUID id) {
        return details.details(id, null);
    }

    public record ScheduleRequest(@NotNull @FutureOrPresent LocalDate firstDueDate) {}

    @PutMapping("/{id}/schedule")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void schedule(@PathVariable UUID id, @Valid @RequestBody ScheduleRequest request) {
        details.initializeSchedule(id, request.firstDueDate());
    }
}
