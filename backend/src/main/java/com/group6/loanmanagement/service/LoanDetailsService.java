package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.*;
import com.group6.loanmanagement.entity.*;
import com.group6.loanmanagement.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.*;
import java.time.*;
import java.util.*;

@Service
public class LoanDetailsService {
    private final LoanRepository loans;
    private final PaymentRepository payments;
    private final LoanService loanService;
    private final RecordEventService events;

    public LoanDetailsService(
            LoanRepository loans,
            PaymentRepository payments,
            LoanService loanService,
            RecordEventService events) {
        this.loans = loans;
        this.payments = payments;
        this.loanService = loanService;
        this.events = events;
    }

    public record Instalment(
            int number,
            LocalDate dueDate,
            BigDecimal amount,
            BigDecimal paid,
            BigDecimal outstanding,
            String status) {}

    public record Decision(String action, String reason, Instant occurredAt) {}

    public record Details(
            LoanResponse loan,
            BigDecimal paid,
            BigDecimal outstanding,
            BigDecimal overdue,
            List<PaymentResponse> payments,
            List<Instalment> schedule,
            List<Decision> decisions,
            boolean scheduleAvailable) {}

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Details details(UUID id, UUID owner) {
        var loan =
                loans.findById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Loan not found"));
        if (owner != null && !owner.equals(loan.getCustomerId()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found");
        var records = payments.findByLoan_IdOrderByPaymentDateAscCreatedAtAsc(id);
        var paid =
                records.stream()
                        .filter(p -> p.getStatus() == PaymentStatus.PAID)
                        .map(Payment::getAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2);
        var schedule = new ArrayList<Instalment>();
        var overdue = BigDecimal.ZERO.setScale(2);
        if (loan.getFirstDueDate() != null) {
            var monthly =
                    loan.getAmount()
                            .divide(BigDecimal.valueOf(loan.getTermMonths()), 2, RoundingMode.DOWN);
            var unallocated = paid;
            for (int i = 0; i < loan.getTermMonths(); i++) {
                var amount =
                        i == loan.getTermMonths() - 1
                                ? loan.getAmount().subtract(monthly.multiply(BigDecimal.valueOf(i)))
                                : monthly;
                var allocated = unallocated.min(amount);
                unallocated = unallocated.subtract(allocated);
                var due = loan.getFirstDueDate().plusMonths(i);
                var remaining = amount.subtract(allocated);
                var today = LocalDate.now(ZoneOffset.UTC);
                String status =
                        remaining.signum() == 0
                                ? "PAID"
                                : due.isBefore(today)
                                        ? "OVERDUE"
                                        : due.equals(today) ? "DUE" : "UPCOMING";
                if (status.equals("OVERDUE")) overdue = overdue.add(remaining);
                schedule.add(new Instalment(i + 1, due, amount, allocated, remaining, status));
            }
        }
        var history =
                events.history(id).stream()
                        .filter(e -> e.kind.startsWith("LOAN_"))
                        .map(e -> new Decision(e.kind, e.reason, e.occurredAt))
                        .toList();
        return new Details(
                loanService.getLoanById(id),
                paid,
                loan.getAmount().subtract(paid),
                overdue,
                records.stream()
                        .map(
                                p ->
                                        new PaymentResponse(
                                                p.getId(),
                                                id,
                                                p.getAmount(),
                                                p.getPaymentDate(),
                                                p.getStatus(),
                                                p.getCreatedAt()))
                        .toList(),
                schedule,
                history,
                loan.getFirstDueDate() != null);
    }

    @Transactional
    public void initializeSchedule(UUID id, LocalDate date) {
        var loan =
                loans.findLockedById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Loan not found"));
        if (loan.getStatus() != LoanStatus.APPROVED && loan.getStatus() != LoanStatus.COMPLETED)
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only approved loans have repayment schedules");
        if (loan.getFirstDueDate() != null)
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "A repayment schedule already exists");
        loan.setFirstDueDate(date);
        events.record(
                id,
                "SCHEDULE_INITIALIZED",
                "First due date set to " + date,
                null,
                null,
                Map.of("firstDueDate", date));
    }
}
