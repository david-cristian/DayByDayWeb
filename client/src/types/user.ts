export interface User {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    email: string;
}

export interface LoginPayload {
    username: string;
    password: string;
}

export interface RegisterPayload {
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    email: string;
}