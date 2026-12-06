package com.group6.loanmanagement.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "payment_receipts")
public class PaymentReceipt {
    @Id public UUID id;

    @Column(nullable = false, length = 200)
    public String fingerprint;

    @Lob
    @Column(nullable = false)
    public String response;
}
