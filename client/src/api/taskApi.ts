import { api } from './client';
import type { Task, TaskStatus } from '../types/task';

export interface CreateTaskPayload {
    title: string;
    description: string;
    dueDate: string;
    status: TaskStatus;
    ownerId: number;
}

export const taskApi = {
    getByUser: async (userId: number): Promise<Task[]> => {
        const response = await api.get<Task[]>(`/tasks/user/${userId}`);
        return response.data;
    },

    create: async (payload: CreateTaskPayload): Promise<Task> => {
        const response = await api.post<Task>('/tasks', payload);
        return response.data;
    },

    update: async (id: number, status: TaskStatus): Promise<Task> => {
        const response = await api.put<Task>(`/tasks/${id}`, null, {
            params: {status}
        });
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/tasks/${id}`);
    },
};