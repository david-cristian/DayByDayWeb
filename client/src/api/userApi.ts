import { api } from './client';
import type { User } from '../types/user';

export interface UpdateProfilePayload {
    firstName: string;
    lastName: string;
    email: string;
}

export interface ChangePasswordPayload {
    currentPassword: string;
    newPassword: string;
}

export const userApi = {
    getById: async (userId: number): Promise<User> => {
        const response = await api.get<User>(`/users/${userId}`);
        return response.data;
    },

    updateProfile: async (userId: number, payload: UpdateProfilePayload): Promise<User> => {
        const response = await api.put<User>(`/users/${userId}`, payload);
        return response.data;
    },

    changePassword: async (userId: number, payload: ChangePasswordPayload): Promise<void> => {
        await api.put(`/users/${userId}/password`, payload);
    },
};