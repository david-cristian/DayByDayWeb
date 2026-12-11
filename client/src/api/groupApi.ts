import { api } from './client';
import type { Group, GroupInvitation } from '../types/group';
import type { Objective } from '../types/objective';
import type { Task, TaskStatus } from '../types/task';

export interface CreateGroupPayload {
    name: string;
    adminId: number;
}

export interface SendInvitePayload {
    inviterId: number;
    inviteeUsername: string;
}

export interface GroupTaskPayload {
    title: string;
    description: string;
    dueDate: string;
    status: TaskStatus;
    ownerId: number;
}

export interface GroupObjectivePayload {
    title: string;
    description?: string;
    dueDate?: string;
    status: TaskStatus;
    ownerId: number;
}

export const groupApi = {
    getByUser: async (userId: number): Promise<Group[]> => {
        const response = await api.get<Group[]>(`/groups/user/${userId}`);
        return response.data;
    },

    getById: async (groupId: number): Promise<Group> => {
        const response = await api.get<Group>(`/groups/${groupId}`);
        return response.data;
    },

    create: async (payload: CreateGroupPayload): Promise<Group> => {
        const response = await api.post<Group>('/groups', payload);
        return response.data;
    },

    removeMember: async (groupId: number, userId: number): Promise<Group> => {
        const response = await api.delete<Group>(`/groups/${groupId}/members/${userId}`);
        return response.data;
    },

    addTask: async (groupId: number, payload: GroupTaskPayload): Promise<Task> => {
        const response = await api.post<Task>(`/groups/${groupId}/tasks`, payload);
        return response.data;
    },

    removeTask: async (groupId: number, taskId: number): Promise<void> => {
        await api.delete(`/groups/${groupId}/tasks/${taskId}`);
    },

    addObjective: async (groupId: number, payload: GroupObjectivePayload): Promise<Objective> => {
        const response = await api.post<Objective>(`/groups/${groupId}/objectives`, payload);
        return response.data;
    },

    removeObjective: async (groupId: number, objectiveId: number): Promise<void> => {
        await api.delete(`/groups/${groupId}/objectives/${objectiveId}`);
    },

    getPendingInvites: async (userId: number): Promise<GroupInvitation[]> => {
        const response = await api.get<GroupInvitation[]>(`/users/${userId}/invites`);
        return response.data;
    },

    sendInvite: async (groupId: number, payload: SendInvitePayload): Promise<GroupInvitation> => {
        const response = await api.post<GroupInvitation>(`/groups/${groupId}/invites`, payload);
        return response.data;
    },

    acceptInvite: async (inviteId: number, userId: number): Promise<void> => {
        await api.post(`/invites/${inviteId}/accept`, null, {
            params: { userId },
        });
    },

    declineInvite: async (inviteId: number, userId: number): Promise<void> => {
        await api.post(`/invites/${inviteId}/decline`, null, {
            params: { userId },
        });
    },
};