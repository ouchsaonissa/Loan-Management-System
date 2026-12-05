package com.group6.loanmanagement.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.UUID;

public class LoanRequest {

    @NotNull private UUID customerId;

    @NotNull
    @DecimalMin(value = "1.00")
    @jakarta.validation.constraints.Digits(integer = 10, fraction = 2)
    private BigDecimal amount;

    @NotNull
    @Min(1)
    @jakarta.validation.constraints.Max(600)
    private Integer termMonths;

    public UUID getCustomerId() {
        return customerId;
    }

    public void setCustomerId(UUID customerId) {
        this.customerId = customerId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public Integer getTermMonths() {
        return termMonths;
    }

    public void setTermMonths(Integer termMonths) {
        this.termMonths = termMonths;
    }
}
