package com.example;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class GroupInvitationService {

    private final IGroupInvitationRepository invitationRepository;
    private final IGroupRepository groupRepository;
    private final IUserRepository userRepository;

    public GroupInvitationService(IGroupInvitationRepository invitationRepository,
                                  IGroupRepository groupRepository,
                                  IUserRepository userRepository) {
        this.invitationRepository = invitationRepository;
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public GroupInvitation sendInvite(Long groupId, Long inviterId, String inviteeUsername) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new ServiceException("Grupul nu a fost găsit."));

        User inviter = userRepository.findById(inviterId)
                .orElseThrow(() -> new ServiceException("Utilizatorul care trimite invitația nu există."));

        User invitee = userRepository.findByUsername(inviteeUsername.trim())
                .orElseThrow(() -> new ServiceException("Utilizatorul @" + inviteeUsername + " nu există."));

        if (invitee.getId().equals(inviterId)) {
            throw new ServiceException("Nu îți poți trimite singur o invitație.");
        }

        if (group.getUsers().contains(invitee)) {
            throw new ServiceException("Utilizatorul face deja parte din acest grup.");
        }

        GroupInvitation invitation = new GroupInvitation();
        invitation.setGroup(group);
        invitation.setInviter(inviter);
        invitation.setInvitee(invitee);
        invitation.setStatus(InvitationStatus.PENDING);

        return invitation;
    }

    public GroupInvitation acceptInvite(Long inviteId, Long currentUserId) {
        GroupInvitation invitation = invitationRepository.findById(inviteId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));

        if (!invitation.getInvitee().getId().equals(currentUserId)) {
            throw new ServiceException("You cannot accept an invitation addressed to another user.");
        }
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ServiceException("This invitation has already been processed.");
        }

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.getGroup().addUser(invitation.getInvitee());
        return invitationRepository.save(invitation);
    }

    public void declineInvite(Long inviteId, Long currentUserId) {
        GroupInvitation invitation = invitationRepository.findById(inviteId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));

        if (!invitation.getInvitee().getId().equals(currentUserId)) {
            throw new ServiceException("You cannot decline an invitation addressed to another user.");
        }
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ServiceException("This invitation has already been processed.");
        }

        invitation.setStatus(InvitationStatus.DECLINED);
    }

    @Transactional(readOnly = true)
    public List<GroupInvitation> getPendingInvitesForUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User with ID: " + userId + " not found.");
        }
        return invitationRepository.findByInviteeIdAndStatus(userId, InvitationStatus.PENDING);
    }
}