package com.group6.loanmanagement.service;

import com.group6.loanmanagement.repository.CustomerRepository;
import com.group6.loanmanagement.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class CurrentCustomer {
    private final UserRepository users;
    private final CustomerRepository customers;

    public CurrentCustomer(UserRepository users, CustomerRepository customers) {
        this.users = users;
        this.customers = customers;
    }

    public UUID idFor(String username) {
        var user =
                users.findByUsername(username)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return customers
                .findByUser_Id(user.getId())
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.CONFLICT, "Customer profile is unavailable"))
                .getId();
    }
}
