package com.group6.loanmanagement.repository;

import com.group6.loanmanagement.entity.Loan;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LoanRepository extends JpaRepository<Loan, UUID> {

    List<Loan> findByCustomerId(UUID customerId);

    boolean existsByCustomerId(UUID customerId);

    @org.springframework.data.jpa.repository.Query(
            "select coalesce(sum(l.amount),0) from Loan l where l.customerId = :customerId"
                    + " and l.status in :statuses")
    java.math.BigDecimal sumPrincipalForCustomer(
            @org.springframework.data.repository.query.Param("customerId") UUID customerId,
            @org.springframework.data.repository.query.Param("statuses")
                    java.util.Collection<com.group6.loanmanagement.entity.LoanStatus> statuses);

    @org.springframework.data.jpa.repository.Lock(
            jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select l from Loan l where l.id = :id")
    java.util.Optional<Loan> findLockedById(
            @org.springframework.data.repository.query.Param("id") UUID id);
}
