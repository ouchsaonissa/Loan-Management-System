package com.group6.loanmanagement.controller;

import com.group6.loanmanagement.dto.LoanRequest;
import com.group6.loanmanagement.dto.LoanResponse;
import com.group6.loanmanagement.service.LoanService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanService loanService;
    private final com.group6.loanmanagement.service.CurrentCustomer currentCustomer;
    private final com.group6.loanmanagement.service.CustomerAccountService customerAccount;

    public LoanController(
            LoanService loanService,
            com.group6.loanmanagement.service.CurrentCustomer currentCustomer,
            com.group6.loanmanagement.service.CustomerAccountService customerAccount) {
        this.loanService = loanService;
        this.currentCustomer = currentCustomer;
        this.customerAccount = customerAccount;
    }

    @GetMapping("/me/account")
    public com.group6.loanmanagement.dto.CustomerAccountResponse myAccount(
            java.security.Principal principal) {
        return customerAccount.summary(currentCustomer.idFor(principal.getName()));
    }

    @GetMapping("/me")
    public List<LoanResponse> myLoans(java.security.Principal principal) {
        return loanService.getLoansByCustomer(currentCustomer.idFor(principal.getName()));
    }

    @PostMapping("/me")
    @ResponseStatus(HttpStatus.CREATED)
    public LoanResponse apply(
            @Valid @RequestBody com.group6.loanmanagement.dto.LoanApplicationRequest request,
            java.security.Principal principal) {
        LoanRequest loan = new LoanRequest();
        loan.setCustomerId(currentCustomer.idFor(principal.getName()));
        loan.setAmount(request.amount());
        loan.setTermMonths(request.termMonths());
        return loanService.createLoan(loan);
    }

    @PutMapping("/{id}")
    public LoanResponse update(@PathVariable UUID id, @Valid @RequestBody LoanRequest request) {
        return loanService.updateLoan(id, request);
    }

    @GetMapping
    public List<LoanResponse> getAllLoans() {
        return loanService.getAllLoans();
    }

    @GetMapping("/{id}")
    public LoanResponse getLoanById(@PathVariable UUID id) {
        return loanService.getLoanById(id);
    }

    @GetMapping("/customer/{customerId}")
    public List<LoanResponse> getLoansByCustomer(@PathVariable UUID customerId) {

        return loanService.getLoansByCustomer(customerId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoanResponse createLoan(@Valid @RequestBody LoanRequest request) {

        return loanService.createLoan(request);
    }

    @PutMapping("/{id}/approve")
    public LoanResponse approveLoan(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false)
                    com.group6.loanmanagement.dto.DecisionRequest request) {

        return loanService.approveLoan(id, request);
    }

    @PutMapping("/{id}/reject")
    public LoanResponse rejectLoan(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false)
                    com.group6.loanmanagement.dto.DecisionRequest request) {

        return loanService.rejectLoan(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLoan(@PathVariable UUID id) {

        loanService.deleteLoan(id);
    }
}
