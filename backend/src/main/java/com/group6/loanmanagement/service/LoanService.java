package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.LoanRequest;
import com.group6.loanmanagement.dto.LoanResponse;
import com.group6.loanmanagement.entity.Customer;
import com.group6.loanmanagement.entity.Loan;
import com.group6.loanmanagement.entity.LoanStatus;
import com.group6.loanmanagement.repository.CustomerRepository;
import com.group6.loanmanagement.repository.LoanRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class LoanService {

    private final LoanRepository loanRepository;
    private final CustomerRepository customerRepository;
    private final RecordEventService events;

    public LoanService(
            LoanRepository loanRepository,
            CustomerRepository customerRepository,
            RecordEventService events) {
        this.loanRepository = loanRepository;
        this.customerRepository = customerRepository;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getAllLoans() {
        return loanRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public LoanResponse getLoanById(UUID id) {
        return toResponse(findLoan(id));
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getLoansByCustomer(UUID customerId) {
        return loanRepository.findByCustomerId(customerId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public LoanResponse createLoan(LoanRequest request) {

        Customer customer =
                customerRepository
                        .findLockedById(request.getCustomerId())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Customer not found"));

        Loan loan = new Loan();

        loan.setCustomerId(customer.getId());
        loan.setAmount(request.getAmount());
        loan.setTermMonths(request.getTermMonths());
        loan.setStatus(LoanStatus.PENDING);

        return toResponse(loanRepository.save(loan));
    }

    @Transactional
    public LoanResponse approveLoan(
            UUID id, com.group6.loanmanagement.dto.DecisionRequest request) {

        return updatePendingLoanStatus(id, LoanStatus.APPROVED, request);
    }

    @Transactional
    public LoanResponse rejectLoan(UUID id, com.group6.loanmanagement.dto.DecisionRequest request) {

        return updatePendingLoanStatus(id, LoanStatus.REJECTED, request);
    }

    private LoanResponse updatePendingLoanStatus(
            UUID id, LoanStatus status, com.group6.loanmanagement.dto.DecisionRequest request) {

        Loan loan = findLockedLoan(id);

        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending loans can be " + status.name().toLowerCase());
        }

        var before = toResponse(loan);
        loan.setStatus(status);
        loan.setDecidedAt(java.time.Instant.now());
        loan.setDecisionReason(
                request == null
                        ? (status == LoanStatus.APPROVED
                                ? "Approved by administrator"
                                : "Application declined. Contact an administrator for details.")
                        : request.reason().trim());
        if (status == LoanStatus.APPROVED)
            loan.setFirstDueDate(java.time.LocalDate.now(java.time.ZoneOffset.UTC).plusMonths(1));
        events.record(
                id,
                "LOAN_" + status,
                loan.getDecisionReason(),
                request == null ? null : request.privateNotes(),
                before,
                toResponse(loan));

        return toResponse(loanRepository.save(loan));
    }

    @Transactional
    public void deleteLoan(UUID id) {

        Loan loan = findLockedLoan(id);

        if (loan.getStatus() != LoanStatus.PENDING && loan.getStatus() != LoanStatus.REJECTED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Approved or completed loan history cannot be deleted");
        }
        loanRepository.delete(loan);
    }

    @Transactional
    public LoanResponse updateLoan(UUID id, LoanRequest request) {
        Loan loan = findLockedLoan(id);
        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only pending loans can be edited");
        }
        if (!loan.getCustomerId().equals(request.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "A loan cannot be moved to another customer");
        }
        loan.setAmount(request.getAmount());
        loan.setTermMonths(request.getTermMonths());
        return toResponse(loanRepository.save(loan));
    }

    private Loan findLockedLoan(UUID id) {
        return loanRepository
                .findLockedById(id)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
    }

    private Loan findLoan(UUID id) {

        return loanRepository
                .findById(id)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
    }

    private LoanResponse toResponse(Loan loan) {

        var response =
                new LoanResponse(
                        loan.getId(),
                        loan.getCustomerId(),
                        loan.getAmount(),
                        loan.getTermMonths(),
                        loan.getStatus(),
                        loan.getCreatedAt());
        response.setDecidedAt(loan.getDecidedAt());
        response.setDecisionReason(loan.getDecisionReason());
        response.setFirstDueDate(loan.getFirstDueDate());
        return response;
    }
}
