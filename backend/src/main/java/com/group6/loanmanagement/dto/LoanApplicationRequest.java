package com.group6.loanmanagement.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record LoanApplicationRequest(
        @NotNull @DecimalMin("1.00") @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @NotNull @Min(1) @Max(600) Integer termMonths) {}
