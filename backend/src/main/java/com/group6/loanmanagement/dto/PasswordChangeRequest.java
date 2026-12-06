package com.group6.loanmanagement.dto;

import jakarta.validation.constraints.*;

public record PasswordChangeRequest(
        @NotBlank String currentPassword, @NotBlank @Size(min = 6, max = 72) String newPassword) {}
