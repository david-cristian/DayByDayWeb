import axios from 'axios';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('daybyday-token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const url: string = error.config?.url ?? '';
        const isAuthRoute = url.includes('/users/login') || url.includes('/users/register');

        if ((status === 401 || status === 403) && !isAuthRoute) {
            localStorage.removeItem('daybyday-token');
            localStorage.removeItem('daybyday-user');
            window.dispatchEvent(new Event('auth:expired'));
        }

        return Promise.reject(error);
    }
);