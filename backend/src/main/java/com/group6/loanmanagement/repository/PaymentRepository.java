package com.group6.loanmanagement.repository;

import com.group6.loanmanagement.entity.Payment;
import com.group6.loanmanagement.entity.PaymentStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    java.util.List<Payment> findByLoan_IdOrderByPaymentDateAscCreatedAtAsc(UUID loanId);

    @Query(
            "select coalesce(sum(p.amount),0) from Payment p where p.loan.id = :loanId and p.status"
                    + " = :status")
    BigDecimal sumForLoan(@Param("loanId") UUID loanId, @Param("status") PaymentStatus status);

    @Query(
            "select coalesce(sum(p.amount),0) from Payment p where p.loan.customerId = :customerId"
                    + " and p.loan.status in :loanStatuses and p.status = :status")
    BigDecimal sumForCustomer(
            @Param("customerId") UUID customerId,
            @Param("loanStatuses")
                    java.util.Collection<com.group6.loanmanagement.entity.LoanStatus> loanStatuses,
            @Param("status") PaymentStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findLockedById(@Param("id") UUID id);
}
