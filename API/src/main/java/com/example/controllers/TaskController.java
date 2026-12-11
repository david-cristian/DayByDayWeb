package com.example.controllers;

import java.util.List;

import com.example.DTOs.RealtimeEvent;
import com.example.DTOs.TaskDtos;
import com.example.Status;
import com.example.Task;
import com.example.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    private final TaskService taskService;
    private final SimpMessagingTemplate messagingTemplate;

    public TaskController(TaskService taskService, SimpMessagingTemplate messagingTemplate) {
        this.taskService = taskService;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<TaskDtos.TaskResponse> create(@Valid @RequestBody TaskDtos.TaskRequest taskRequest) {
        Task task = new Task();
        task.setTitle(taskRequest.title());
        task.setDescription(taskRequest.description());
        task.setDueDate(taskRequest.dueDate());
        if (taskRequest.status() != null) {
            task.setStatus(taskRequest.status());
        }

        Task created = taskService.create(taskRequest.ownerId(), task);
        TaskDtos.TaskResponse response = TaskDtos.TaskResponse.from(created);

        messagingTemplate.convertAndSend(
                "/topic/users/" + taskRequest.ownerId(),
                new RealtimeEvent("TASK_CREATED", response.id(), null, response)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/user/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<TaskDtos.TaskResponse>> getByUser(@PathVariable Long userId) {
        List<TaskDtos.TaskResponse> tasks = taskService.getTasksByUser(userId).stream()
                .map(TaskDtos.TaskResponse::from)
                .toList();
        return ResponseEntity.ok(tasks);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<TaskDtos.TaskResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(TaskDtos.TaskResponse.from(taskService.getById(id)));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Task existing = taskService.getById(id);
        Long groupId = existing.getGroup() != null ? existing.getGroup().getId() : null;
        Long ownerId = existing.getOwner() != null ? existing.getOwner().getId() : null;

        taskService.delete(id);

        if (groupId != null) {
            messagingTemplate.convertAndSend(
                    "/topic/groups/" + groupId,
                    new RealtimeEvent("TASK_DELETED", id, groupId, null)
            );
        } else if (ownerId != null) {
            messagingTemplate.convertAndSend(
                    "/topic/users/" + ownerId,
                    new RealtimeEvent("TASK_DELETED", id, null, null)
            );
        }

        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<TaskDtos.TaskResponse> updateStatus(@PathVariable Long id, @RequestParam Status status) {
        Task updated = taskService.updateStatus(id, status);
        TaskDtos.TaskResponse response = TaskDtos.TaskResponse.from(updated);

        if (updated.getGroup() != null) {
            Long groupId = updated.getGroup().getId();
            messagingTemplate.convertAndSend(
                    "/topic/groups/" + groupId,
                    new RealtimeEvent("TASK_UPDATED", response.id(), groupId, response)
            );
        } else if (updated.getOwner() != null) {
            messagingTemplate.convertAndSend(
                    "/topic/users/" + updated.getOwner().getId(),
                    new RealtimeEvent("TASK_UPDATED", response.id(), null, response)
            );
        }

        return ResponseEntity.ok(response);
    }
}