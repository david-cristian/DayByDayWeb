package com.example.controllers;

import java.util.List;

import com.example.DTOs.GroupDtos;
import com.example.DTOs.GroupInvitationDtos;
import com.example.DTOs.RealtimeEvent;
import com.example.GroupInvitation;
import com.example.GroupInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class GroupInvitationController {
    private final GroupInvitationService groupInvitationService;
    private final SimpMessagingTemplate messagingTemplate;

    public GroupInvitationController(
            GroupInvitationService groupInvitationService,
            SimpMessagingTemplate messagingTemplate) {
        this.groupInvitationService = groupInvitationService;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping("/groups/{groupId}/invites")
    @Transactional
    public ResponseEntity<GroupInvitationDtos.GroupInvitationResponse> sendInvite(
            @PathVariable Long groupId,
            @Valid @RequestBody GroupInvitationDtos.SendInviteRequest request) {
        GroupInvitation invitation = groupInvitationService.sendInvite(
                groupId,
                request.inviterId(),
                request.inviteeUsername()
        );
        GroupInvitationDtos.GroupInvitationResponse response =
                GroupInvitationDtos.GroupInvitationResponse.from(invitation);

        Long inviteeId = invitation.getInvitee().getId();
        messagingTemplate.convertAndSend(
                "/topic/users/" + inviteeId,
                new RealtimeEvent("INVITE_RECEIVED", response.id(), groupId, response)
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/users/{userId}/invites")
    @Transactional(readOnly = true)
    public ResponseEntity<List<GroupInvitationDtos.GroupInvitationResponse>> getUserPendingInvites(
            @PathVariable Long userId) {
        List<GroupInvitationDtos.GroupInvitationResponse> invites = groupInvitationService
                .getPendingInvitesForUser(userId)
                .stream()
                .map(GroupInvitationDtos.GroupInvitationResponse::from)
                .toList();
        return ResponseEntity.ok(invites);
    }

    @PostMapping("/invites/{inviteId}/accept")
    @Transactional
    public ResponseEntity<Void> acceptInvite(
            @PathVariable Long inviteId,
            @RequestParam Long userId) {
        GroupInvitation accepted = groupInvitationService.acceptInvite(inviteId, userId);
        Long groupId = accepted.getGroup().getId();
        GroupDtos.GroupResponse groupResponse = GroupDtos.GroupResponse.from(accepted.getGroup());

        messagingTemplate.convertAndSend(
                "/topic/users/" + userId,
                new RealtimeEvent("INVITE_ACCEPTED", inviteId, groupId, groupResponse)
        );
        messagingTemplate.convertAndSend(
                "/topic/groups/" + groupId,
                new RealtimeEvent("GROUP_UPDATED", groupId, groupId, groupResponse)
        );

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invites/{inviteId}/decline")
    @Transactional
    public ResponseEntity<Void> declineInvite(
            @PathVariable Long inviteId,
            @RequestParam Long userId) {
        groupInvitationService.declineInvite(inviteId, userId);

        messagingTemplate.convertAndSend(
                "/topic/users/" + userId,
                new RealtimeEvent("INVITE_DECLINED", inviteId, null, null)
        );

        return ResponseEntity.noContent().build();
    }
}