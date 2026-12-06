package com.group6.loanmanagement.repository;

import com.group6.loanmanagement.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    @org.springframework.data.jpa.repository.Lock(
            jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query(
            "select u from User u where u.username = :username")
    Optional<User> findLockedByUsername(
            @org.springframework.data.repository.query.Param("username") String username);

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);
}
