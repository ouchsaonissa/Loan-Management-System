package com.group6.loanmanagement.repository;

import com.group6.loanmanagement.entity.RecordEvent;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.*;

public interface RecordEventRepository extends JpaRepository<RecordEvent, UUID> {
    List<RecordEvent> findBySubjectIdOrderByOccurredAtAscIdAsc(UUID subjectId);

    List<RecordEvent> findAllByOrderByOccurredAtDescIdDesc();
}
