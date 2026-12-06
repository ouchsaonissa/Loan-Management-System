package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.*;
import com.group6.loanmanagement.entity.*;
import com.group6.loanmanagement.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@Service
public class PaymentService {
    private final PaymentRepository payments;
    private final LoanRepository loans;
    private final RecordEventService events;
    private final PaymentReceiptRepository receipts;
    private final com.fasterxml.jackson.databind.ObjectMapper mapper;
    @jakarta.persistence.PersistenceContext private jakarta.persistence.EntityManager entityManager;

    public PaymentService(
            PaymentRepository payments,
            LoanRepository loans,
            RecordEventService events,
            PaymentReceiptRepository receipts,
            com.fasterxml.jackson.databind.ObjectMapper mapper) {
        this.payments = payments;
        this.loans = loans;
        this.events = events;
        this.receipts = receipts;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> list() {
        return payments.findAll().stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse get(UUID id) {
        return response(find(id));
    }

    @Transactional(readOnly = true)
    public Map<String, BigDecimal> balance(UUID loanId) {
        Loan loan = loans.findById(loanId).orElseThrow(() -> missing("Loan"));
        BigDecimal paid = payments.sumForLoan(loanId, PaymentStatus.PAID);
        return Map.of(
                "principal",
                loan.getAmount(),
                "paid",
                paid,
                "outstanding",
                loan.getAmount().subtract(paid));
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public PaymentResponse create(PaymentRequest request, UUID requestId) {
        Loan loan = lockLoan(request.loanId());
        String fingerprint =
                request.loanId()
                        + ":"
                        + request.amount().stripTrailingZeros().toPlainString()
                        + ":"
                        + request.paymentDate()
                        + ":"
                        + request.status();
        if (requestId != null) {
            var prior = receipts.findById(requestId);
            if (prior.isPresent()) {
                if (!prior.get().fingerprint.equals(fingerprint))
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "This payment request was already used with different details. Start a"
                                    + " new payment.");
                try {
                    return mapper.readValue(prior.get().response, PaymentResponse.class);
                } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
                    throw new IllegalStateException(e);
                }
            }
        }
        Payment payment = new Payment();
        payment.setLoan(loan);
        apply(payment, request);
        payments.saveAndFlush(payment);
        reconcile(loan);
        var result = response(payment);
        events.record(payment.getId(), "PAYMENT_CREATED", "Payment recorded", null, null, result);
        if (requestId != null) {
            var receipt = new PaymentReceipt();
            receipt.id = requestId;
            receipt.fingerprint = fingerprint;
            receipt.response = events.json(result);
            // Explicit persist is essential for an assigned request UUID: merge
            // could overwrite a concurrent receipt created against another loan.
            // The primary key must reject that insert and roll back this payment.
            try {
                entityManager.persist(receipt);
                entityManager.flush();
            } catch (jakarta.persistence.EntityExistsException
                    | org.hibernate.exception.ConstraintViolationException collision) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This payment request was recorded concurrently. Reload and retry the"
                            + " original request.",
                        collision);
            }
        }
        return result;
    }

    // MySQL repeatable-read snapshots taken before the loan lock could miss another
    // committed correction. Read committed keeps the balance check current under that lock.
    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public PaymentResponse update(UUID id, PaymentRequest request, String reason) {
        reason = correctionReason(reason);
        UUID loanId = find(id).getLoan().getId();
        if (!loanId.equals(request.loanId()))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "A payment cannot be moved to another loan");
        Loan loan = lockLoan(loanId);
        Payment payment = payments.findLockedById(id).orElseThrow(() -> missing("Payment"));
        var before = response(payment);
        apply(payment, request);
        payments.saveAndFlush(payment);
        reconcile(loan);
        events.record(id, "PAYMENT_CORRECTED", reason, null, before, response(payment));
        return response(payment);
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public void delete(UUID id, String reason) {
        reason = correctionReason(reason);
        UUID loanId = find(id).getLoan().getId();
        Loan loan = lockLoan(loanId);
        Payment payment = payments.findLockedById(id).orElseThrow(() -> missing("Payment"));
        events.record(id, "PAYMENT_DELETED", reason, null, response(payment), null);
        payments.delete(payment);
        payments.flush();
        reconcile(loan);
    }

    private String correctionReason(String reason) {
        if (reason == null || reason.isBlank() || reason.length() > 1000)
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "A correction reason of 1–1000 characters is required");
        return reason.trim();
    }

    private void apply(Payment payment, PaymentRequest request) {
        if (request.status() == PaymentStatus.PAID
                && request.paymentDate().isAfter(LocalDate.now(ZoneOffset.UTC))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "A paid payment cannot have a future date");
        }
        if (request.amount().compareTo(payment.getLoan().getAmount()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Payment amount exceeds loan principal");
        }
        payment.setAmount(request.amount());
        payment.setPaymentDate(request.paymentDate());
        payment.setStatus(request.status());
    }

    private Loan lockLoan(UUID id) {
        Loan loan = loans.findLockedById(id).orElseThrow(() -> missing("Loan"));
        if (loan.getStatus() != LoanStatus.APPROVED && loan.getStatus() != LoanStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Payments require an approved loan");
        }
        return loan;
    }

    private void reconcile(Loan loan) {
        BigDecimal paid = payments.sumForLoan(loan.getId(), PaymentStatus.PAID);
        if (paid.compareTo(loan.getAmount()) > 0)
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Payment exceeds the outstanding balance");
        loan.setStatus(
                paid.compareTo(loan.getAmount()) == 0 ? LoanStatus.COMPLETED : LoanStatus.APPROVED);
        loans.save(loan);
    }

    private Payment find(UUID id) {
        return payments.findById(id).orElseThrow(() -> missing("Payment"));
    }

    private ResponseStatusException missing(String type) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, type + " not found");
    }

    private PaymentResponse response(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getLoan().getId(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getStatus(),
                payment.getCreatedAt());
    }
}
