package com.group6.loanmanagement.controller;

import com.group6.loanmanagement.dto.*;
import com.group6.loanmanagement.service.*;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/account")
public class AccountController {
    private final CurrentCustomer current;
    private final CustomerService customers;
    private final AccountSettingsService settings;

    public AccountController(
            CurrentCustomer current, CustomerService customers, AccountSettingsService settings) {
        this.current = current;
        this.customers = customers;
        this.settings = settings;
    }

    @GetMapping("/profile")
    public CustomerResponse profile(Principal principal) {
        return customers.getCustomerById(current.idFor(principal.getName()));
    }

    @PutMapping("/profile")
    public CustomerResponse update(
            Principal principal, @Valid @RequestBody CustomerRequest request) {
        return customers.updateCustomer(current.idFor(principal.getName()), request);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void password(Principal principal, @Valid @RequestBody PasswordChangeRequest request) {
        settings.changePassword(principal.getName(), request);
    }
}
