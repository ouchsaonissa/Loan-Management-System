package com.group6.loanmanagement.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "loans")
public class Loan {

    @Id @GeneratedValue private UUID id;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @jakarta.persistence.ManyToOne(fetch = jakarta.persistence.FetchType.LAZY, optional = false)
    @jakarta.persistence.JoinColumn(
            name = "customer_id",
            insertable = false,
            updatable = false,
            foreignKey = @jakarta.persistence.ForeignKey(name = "fk_loans_customer"))
    private Customer customer;

    @jakarta.persistence.Version
    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long version;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private Integer termMonths;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LoanStatus status;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant decidedAt;

    @Column(length = 1000)
    private String decisionReason;

    private java.time.LocalDate firstDueDate;

    public Instant getDecidedAt() {
        return decidedAt;
    }

    public void setDecidedAt(Instant value) {
        decidedAt = value;
    }

    public String getDecisionReason() {
        return decisionReason;
    }

    public void setDecisionReason(String value) {
        decisionReason = value;
    }

    public java.time.LocalDate getFirstDueDate() {
        return firstDueDate;
    }

    public void setFirstDueDate(java.time.LocalDate value) {
        firstDueDate = value;
    }

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();

        if (status == null) {
            status = LoanStatus.PENDING;
        }
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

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

    public LoanStatus getStatus() {
        return status;
    }

    public void setStatus(LoanStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
