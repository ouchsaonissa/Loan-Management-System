package com.group6.loanmanagement.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "record_events",
        indexes = @Index(name = "idx_event_subject", columnList = "subject_id"))
public class RecordEvent {
    @Id @GeneratedValue public UUID id;

    @Column(name = "subject_id", nullable = false)
    public UUID subjectId;

    @Column(nullable = false, length = 30)
    public String kind;

    @Column(nullable = false, length = 100)
    public String actor;

    @Column(nullable = false, length = 1000)
    public String reason;

    @Column(length = 1000)
    public String privateNotes;

    @Lob public String beforeValue;
    @Lob public String afterValue;

    @Column(nullable = false)
    public Instant occurredAt;
}
