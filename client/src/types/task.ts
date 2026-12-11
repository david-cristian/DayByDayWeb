export type TaskStatus = 'IN_PROGRESS' | 'FINISHED';

export interface Task {
    id: number;
    title: string;
    description: string;
    dueDate: string;
    status: TaskStatus;
}