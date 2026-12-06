package com.group6.loanmanagement.service;

import com.group6.loanmanagement.entity.*;
import com.group6.loanmanagement.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {
    private final LoanRepository loans;
    private final PaymentRepository payments;
    private final CustomerRepository customers;

    public ReportService(
            LoanRepository loans, PaymentRepository payments, CustomerRepository customers) {
        this.loans = loans;
        this.payments = payments;
        this.customers = customers;
    }

    public record Row(
            UUID id,
            UUID loanId,
            String customerName,
            BigDecimal amount,
            LocalDate date,
            String status) {}

    public record Report(
            String type,
            LocalDate from,
            LocalDate to,
            String status,
            int count,
            BigDecimal totalAmount,
            BigDecimal paidAmount,
            List<Row> rows) {}

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Report report(String type, LocalDate from, LocalDate to, String status) {
        if (from.isAfter(to))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
        if (!List.of("loans", "payments").contains(type))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose loans or payments");
        String filter = status == null ? "ALL" : status.toUpperCase(Locale.ROOT);
        try {
            if (!filter.equals("ALL")) {
                if (type.equals("loans")) LoanStatus.valueOf(filter);
                else PaymentStatus.valueOf(filter);
            }
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid report status");
        }
        var names =
                customers.findAll().stream()
                        .collect(Collectors.toMap(Customer::getId, Customer::getFullName));
        var loanMap = loans.findAll().stream().collect(Collectors.toMap(Loan::getId, l -> l));
        List<Row> rows;
        if (type.equals("loans"))
            rows =
                    loanMap.values().stream()
                            .map(
                                    l ->
                                            new Row(
                                                    l.getId(),
                                                    l.getId(),
                                                    names.getOrDefault(
                                                            l.getCustomerId(),
                                                            "Customer unavailable"),
                                                    l.getAmount(),
                                                    l.getCreatedAt()
                                                            .atOffset(ZoneOffset.UTC)
                                                            .toLocalDate(),
                                                    l.getStatus().name()))
                            .toList();
        else
            rows =
                    payments.findAll().stream()
                            .map(
                                    p ->
                                            new Row(
                                                    p.getId(),
                                                    p.getLoan().getId(),
                                                    names.getOrDefault(
                                                            p.getLoan().getCustomerId(),
                                                            "Customer unavailable"),
                                                    p.getAmount(),
                                                    p.getPaymentDate(),
                                                    p.getStatus().name()))
                            .toList();
        rows =
                rows.stream()
                        .filter(
                                r ->
                                        !r.date().isBefore(from)
                                                && !r.date().isAfter(to)
                                                && (filter.equals("ALL")
                                                        || filter.equals(r.status())))
                        .sorted(Comparator.comparing(Row::date).reversed().thenComparing(Row::id))
                        .toList();
        var total =
                rows.stream().map(Row::amount).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2);
        var received =
                rows.stream()
                        .filter(r -> type.equals("payments") && r.status().equals("PAID"))
                        .map(Row::amount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .setScale(2);
        return new Report(type, from, to, filter, rows.size(), total, received, rows);
    }

    public String csv(Report report) {
        StringBuilder result =
                new StringBuilder("Reference,Loan,Customer,Amount USD,Date UTC,Status\r\n");
        for (var row : report.rows())
            result.append(
                            String.join(
                                    ",",
                                    cell(row.id().toString()),
                                    cell(row.loanId().toString()),
                                    cell(row.customerName()),
                                    cell(row.amount().toPlainString()),
                                    cell(row.date().toString()),
                                    cell(row.status())))
                    .append("\r\n");
        return result.toString();
    }

    private String cell(String text) {
        String leading = text.stripLeading();
        if (!leading.isEmpty() && "=+-@".indexOf(leading.charAt(0)) >= 0) text = "'" + text;
        return "\"" + text.replace("\"", "\"\"") + "\"";
    }
}
