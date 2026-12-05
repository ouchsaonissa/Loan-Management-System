package com.group6.loanmanagement.dto;

import com.group6.loanmanagement.entity.PaymentStatus;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record PaymentRequest(
        @NotNull UUID loanId,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @NotNull LocalDate paymentDate,
        @NotNull PaymentStatus status) {}
