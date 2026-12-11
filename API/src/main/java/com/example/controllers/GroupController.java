package com.example.controllers;

import java.util.List;

import com.example.DTOs.GroupDtos;
import com.example.DTOs.ObjectiveDtos;
import com.example.DTOs.RealtimeEvent;
import com.example.DTOs.TaskDtos;
import com.example.Group;
import com.example.GroupService;
import com.example.Objective;
import com.example.Task;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/groups")
public class GroupController {
    private final GroupService groupService;
    private final SimpMessagingTemplate messagingTemplate;

    public GroupController(GroupService groupService, SimpMessagingTemplate messagingTemplate) {
        this.groupService = groupService;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<GroupDtos.GroupResponse> create(@Valid @RequestBody GroupDtos.CreateGroupRequest request) {
        Group created = groupService.createGroup(request.name(), request.adminId());
        GroupDtos.GroupResponse response = GroupDtos.GroupResponse.from(created);

        messagingTemplate.convertAndSend(
                "/topic/users/" + request.adminId(),
                new RealtimeEvent("GROUP_CREATED", response.id(), response.id(), response)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/user/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<GroupDtos.GroupResponse>> getByUser(@PathVariable Long userId) {
        List<GroupDtos.GroupResponse> groups = groupService.getGroupsByUser(userId).stream()
                .map(GroupDtos.GroupResponse::from)
                .toList();
        return ResponseEntity.ok(groups);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<GroupDtos.GroupResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(GroupDtos.GroupResponse.from(groupService.getGroupById(id)));
    }

    @PostMapping("/{groupId}/members/{userId}")
    @Transactional
    public ResponseEntity<GroupDtos.GroupResponse> addMember(@PathVariable Long groupId, @PathVariable Long userId) {
        Group updated = groupService.addUserToGroup(groupId, userId);
        GroupDtos.GroupResponse response = GroupDtos.GroupResponse.from(updated);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("GROUP_UPDATED", groupId, groupId, response)
        );
        messagingTemplate.convertAndSend(
                "/topic/users/" + userId,
                new RealtimeEvent("GROUP_JOINED", groupId, groupId, response)
        );
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{groupId}/members/{userId}")
    @Transactional
    public ResponseEntity<GroupDtos.GroupResponse> removeMember(@PathVariable Long groupId, @PathVariable Long userId) {
        Group updated = groupService.removeUserFromGroup(groupId, userId);
        GroupDtos.GroupResponse response = GroupDtos.GroupResponse.from(updated);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("GROUP_UPDATED", groupId, groupId, response)
        );
        messagingTemplate.convertAndSend(
                "/topic/users/" + userId,
                new RealtimeEvent("GROUP_LEFT", groupId, groupId, null)
        );
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{groupId}/tasks")
    @Transactional
    public ResponseEntity<TaskDtos.TaskResponse> addTask(
            @PathVariable Long groupId,
            @Valid @RequestBody TaskDtos.TaskRequest request) {
        Task task = new Task();
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setDueDate(request.dueDate());
        if (request.status() != null) {
            task.setStatus(request.status());
        }

        Task created = groupService.addTaskToGroup(groupId, task, request.ownerId());
        TaskDtos.TaskResponse response = TaskDtos.TaskResponse.from(created);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("TASK_CREATED", response.id(), groupId, response)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{groupId}/tasks/{taskId}")
    @Transactional
    public ResponseEntity<Void> removeTask(@PathVariable Long groupId, @PathVariable Long taskId) {
        groupService.removeTaskFromGroup(groupId, taskId);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("TASK_DELETED", taskId, groupId, null)
        );
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{groupId}/objectives")
    @Transactional
    public ResponseEntity<ObjectiveDtos.ObjectiveResponse> addObjective(
            @PathVariable Long groupId,
            @Valid @RequestBody ObjectiveDtos.ObjectiveResponse request) {
        Objective objective = new Objective();
        objective.setTitle(request.title());
        objective.setDescription(request.description());
        objective.setDueDate(request.dueDate());
        if (request.status() != null) {
            objective.setStatus(request.status());
        }

        Objective created = groupService.addObjectiveToGroup(groupId, objective, request.ownerId());
        ObjectiveDtos.ObjectiveResponse response = ObjectiveDtos.ObjectiveResponse.from(created);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("OBJECTIVE_CREATED", response.id(), groupId, response)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{groupId}/objectives/{objectiveId}")
    @Transactional
    public ResponseEntity<Void> removeObjective(@PathVariable Long groupId, @PathVariable Long objectiveId) {
        groupService.removeObjectiveFromGroup(groupId, objectiveId);

        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("OBJECTIVE_DELETED", objectiveId, groupId, null)
        );
        return ResponseEntity.noContent().build();
    }
}