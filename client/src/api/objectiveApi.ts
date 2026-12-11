import { api } from './client';
import type { Objective } from '../types/objective';
import type {TaskStatus} from "../types/task.ts";

export interface CreateObjectivePayload {
    title: string;
    description?: string;
    targetDate?: string;
    status?: TaskStatus;
    ownerId: number;
}

export const objectiveApi = {
    getAll: async (): Promise<Objective[]> => {
        const response = await api.get<Objective[]>('/objectives');
        return response.data;
    },

    create: async (payload: CreateObjectivePayload): Promise<Objective> => {
        const response = await api.post<Objective>('/objectives', payload);
        return response.data;
    },

    update: async (id: number, status: TaskStatus): Promise<Objective> => {
        const response = await api.put<Objective>(`/objectives/${id}`, null, {
            params: {status}
        });
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/objectives/${id}`);
    },
};