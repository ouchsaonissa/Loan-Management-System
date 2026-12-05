package com.group6.loanmanagement.dto;

import com.group6.loanmanagement.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        UUID loanId,
        BigDecimal amount,
        LocalDate paymentDate,
        PaymentStatus status,
        Instant createdAt) {}
