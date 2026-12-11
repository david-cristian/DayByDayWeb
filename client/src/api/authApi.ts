import { api } from './client';
import type { LoginPayload, RegisterPayload } from '../types/user';
import type {AuthResponse} from "../types/AuthResponse.ts";

export const authApi = {
    login: async (payload: LoginPayload): Promise<AuthResponse> => {
        const response = await api.post<AuthResponse>('/users/login', payload);
        return response.data;
    },

    register: async (payload: RegisterPayload): Promise<AuthResponse> => {
        const response = await api.post<AuthResponse>('/users/register', payload);
        return response.data;
    },
};