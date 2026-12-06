package com.group6.loanmanagement.dto;

import jakarta.validation.constraints.*;

public record DecisionRequest(
        @NotBlank @Size(max = 1000) String reason, @Size(max = 1000) String privateNotes) {}
