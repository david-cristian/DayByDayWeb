package com.example.controllers;

import java.util.List;

import com.example.DTOs.ObjectiveDtos;
import com.example.DTOs.RealtimeEvent;
import com.example.Objective;
import com.example.ObjectiveService;
import com.example.Status;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/objectives")
public class ObjectiveController {
    private final ObjectiveService objectiveService;
    private final SimpMessagingTemplate messagingTemplate;

    public ObjectiveController(ObjectiveService objectiveService, SimpMessagingTemplate messagingTemplate) {
        this.objectiveService = objectiveService;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ObjectiveDtos.ObjectiveResponse> create(
            @Valid @RequestBody ObjectiveDtos.ObjectiveRequest request) {
        Objective objective = new Objective();
        objective.setTitle(request.title());
        objective.setDescription(request.description());
        objective.setDueDate(request.dueDate());
        if (request.status() != null) {
            objective.setStatus(request.status());
        }

        Objective created = objectiveService.create(request.ownerId(), objective);
        ObjectiveDtos.ObjectiveResponse response = ObjectiveDtos.ObjectiveResponse.from(created);

        messagingTemplate.convertAndSend(
                "/topic/users/" + request.ownerId(),
                new RealtimeEvent("OBJECTIVE_CREATED", response.id(), null, response)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<ObjectiveDtos.ObjectiveResponse>> getAll() {
        List<ObjectiveDtos.ObjectiveResponse> objectives = objectiveService.getAll().stream()
                .map(ObjectiveDtos.ObjectiveResponse::from)
                .toList();
        return ResponseEntity.ok(objectives);
    }

    @GetMapping("/user/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ObjectiveDtos.ObjectiveResponse>> getByUser(@PathVariable Long userId) {
        List<ObjectiveDtos.ObjectiveResponse> objectives = objectiveService.getObjectivesByUser(userId).stream()
                .map(ObjectiveDtos.ObjectiveResponse::from)
                .toList();
        return ResponseEntity.ok(objectives);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<ObjectiveDtos.ObjectiveResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ObjectiveDtos.ObjectiveResponse.from(objectiveService.getById(id)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<ObjectiveDtos.ObjectiveResponse> updateStatus(
            @PathVariable Long id,
            @RequestParam Status status) {
        Objective updated = objectiveService.updateStatus(id, status);
        ObjectiveDtos.ObjectiveResponse response = ObjectiveDtos.ObjectiveResponse.from(updated);

        if (updated.getGroup() != null) {
            Long groupId = updated.getGroup().getId();
            messagingTemplate.convertAndSend(
                    "/topic/groups/" + groupId,
                    new RealtimeEvent("OBJECTIVE_UPDATED", response.id(), groupId, response)
            );
        } else if (updated.getOwner() != null) {
            messagingTemplate.convertAndSend(
                    "/topic/users/" + updated.getOwner().getId(),
                    new RealtimeEvent("OBJECTIVE_UPDATED", response.id(), null, response)
            );
        }

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Objective existing = objectiveService.getById(id);
        Long groupId = existing.getGroup() != null ? existing.getGroup().getId() : null;
        Long ownerId = existing.getOwner() != null ? existing.getOwner().getId() : null;

        objectiveService.delete(id);

        if (groupId != null) {
            messagingTemplate.convertAndSend(
                    "/topic/groups/" + groupId,
                    new RealtimeEvent("OBJECTIVE_DELETED", id, groupId, null)
            );
        } else if (ownerId != null) {
            messagingTemplate.convertAndSend(
                    "/topic/users/" + ownerId,
                    new RealtimeEvent("OBJECTIVE_DELETED", id, null, null)
            );
        }

        return ResponseEntity.noContent().build();
    }
}