package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.CustomerAccountResponse;
import com.group6.loanmanagement.entity.LoanStatus;
import com.group6.loanmanagement.entity.PaymentStatus;
import com.group6.loanmanagement.repository.LoanRepository;
import com.group6.loanmanagement.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
public class CustomerAccountService {
    private final LoanRepository loans;
    private final PaymentRepository payments;

    public CustomerAccountService(LoanRepository loans, PaymentRepository payments) {
        this.loans = loans;
        this.payments = payments;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public CustomerAccountResponse summary(UUID customerId) {
        var creditedStatuses = List.of(LoanStatus.APPROVED, LoanStatus.COMPLETED);
        // Approved principal is immutable and cannot be deleted. Deriving the demo
        // credits from these loans also supports existing approvals without a backfill
        // or a second mutable balance that could be credited twice.
        var credited = loans.sumPrincipalForCustomer(customerId, creditedStatuses)
                .setScale(2, RoundingMode.UNNECESSARY);
        var repaid = payments.sumForCustomer(customerId, creditedStatuses, PaymentStatus.PAID)
                .setScale(2, RoundingMode.UNNECESSARY);
        // Payments are externally recorded repayments, not withdrawals from this
        // demo account. The app currently has no spending or transfer workflow.
        return new CustomerAccountResponse("USD", credited, repaid, credited.subtract(repaid));
    }
}
