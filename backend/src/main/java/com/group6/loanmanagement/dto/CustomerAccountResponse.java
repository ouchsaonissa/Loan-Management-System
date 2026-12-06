package com.group6.loanmanagement.dto;

import java.math.BigDecimal;

public record CustomerAccountResponse(
        String currency,
        BigDecimal accountBalance,
        BigDecimal totalRepaid,
        BigDecimal outstandingBalance) {}
