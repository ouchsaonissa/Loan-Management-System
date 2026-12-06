package com.group6.loanmanagement.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.group6.loanmanagement.entity.RecordEvent;
import com.group6.loanmanagement.repository.RecordEventRepository;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class RecordEventService {
    private final RecordEventRepository events;
    private final ObjectMapper mapper;

    public RecordEventService(RecordEventRepository events, ObjectMapper mapper) {
        this.events = events;
        this.mapper = mapper;
    }

    public String json(Object value) {
        try {
            return value == null ? null : mapper.writeValueAsString(value);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    public void record(
            UUID id, String kind, String reason, String notes, Object before, Object after) {
        var event = new RecordEvent();
        event.subjectId = id;
        event.kind = kind;
        event.actor = SecurityContextHolder.getContext().getAuthentication().getName();
        event.reason = reason;
        event.privateNotes = notes;
        event.beforeValue = json(before);
        event.afterValue = json(after);
        event.occurredAt = Instant.now();
        events.save(event);
    }

    public List<RecordEvent> history(UUID id) {
        return events.findBySubjectIdOrderByOccurredAtAscIdAsc(id);
    }

    public List<RecordEvent> all() {
        return events.findAllByOrderByOccurredAtDescIdDesc();
    }
}
