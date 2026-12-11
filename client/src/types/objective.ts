import type {TaskStatus} from "./task";

export interface Objective {
    id: number;
    title: string;
    description?: string;
    targetDate?: string;
    status: TaskStatus;
}