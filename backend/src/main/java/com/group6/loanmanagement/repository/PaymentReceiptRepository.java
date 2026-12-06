package com.group6.loanmanagement.repository;

import com.group6.loanmanagement.entity.PaymentReceipt;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface PaymentReceiptRepository extends JpaRepository<PaymentReceipt, UUID> {}
