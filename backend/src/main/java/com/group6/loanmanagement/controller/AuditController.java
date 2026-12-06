package com.group6.loanmanagement.controller;

import com.group6.loanmanagement.entity.RecordEvent;
import com.group6.loanmanagement.service.RecordEventService;

import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/audit")
public class AuditController {
    private final RecordEventService events;

    public AuditController(RecordEventService events) {
        this.events = events;
    }

    @GetMapping
    public List<RecordEvent> all() {
        return events.all();
    }

    @GetMapping("/{id}")
    public List<RecordEvent> history(@PathVariable UUID id) {
        return events.history(id);
    }
}
