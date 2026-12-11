import { useEffect, useRef, useState } from 'react';
import { taskApi } from '../api/taskApi';
import { TaskForm } from '../components/TaskForm';
import { TaskItem } from '../components/TaskItem';
import type { RealtimeEvent } from '../hooks/useRealtimeEvents';
import type { Task, TaskStatus } from '../types/task';

type FilterOption = 'ALL' | TaskStatus;

interface TaskViewProps {
    userId: number;
    lastEvent?: RealtimeEvent | null;
}

export function TasksView({ userId, lastEvent }: TaskViewProps) {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [filter, setFilter] = useState<FilterOption>('ALL');
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const lastProcessedRef = useRef<RealtimeEvent | null>(lastEvent ?? null);

    useEffect(() => {
        async function loadTasks() {
            try {
                setLoading(true);
                setError(null);
                const data = await taskApi.getByUser(userId);
                setTasks(data);
            } catch {
                setError('Nu s-au putut încărca task-urile din server.');
            } finally {
                setLoading(false);
            }
        }
        loadTasks();
    }, [userId]);

    useEffect(() => {
        if (!lastEvent || lastEvent === lastProcessedRef.current) return;
        lastProcessedRef.current = lastEvent;

        if (lastEvent.groupId != null) return;

        if (lastEvent.type === 'TASK_CREATED') {
            const incoming = lastEvent.payload as Task;
            setTasks((prev) => (prev.some((t) => t.id === incoming.id) ? prev : [incoming, ...prev]));
        } else if (lastEvent.type === 'TASK_UPDATED') {
            const updated = lastEvent.payload as Task;
            setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        } else if (lastEvent.type === 'TASK_DELETED') {
            setTasks((prev) => prev.filter((t) => t.id !== lastEvent.entityId));
        }
    }, [lastEvent]);

    async function handleAddTask(title: string, description: string, dueDate: string) {
        try {
            const formattedDate = dueDate.length === 16 ? `${dueDate}:00` : dueDate;
            const created = await taskApi.create({
                title,
                description,
                dueDate: formattedDate,
                status: 'IN_PROGRESS',
                ownerId: userId,
            });
            setTasks((prev) => (prev.some((t) => t.id === created.id) ? prev : [created, ...prev]));
        } catch {
            setError('Eroare la salvarea task-ului în baza de date.');
        }
    }

    async function handleToggleStatus(id: number) {
        const target = tasks.find((t) => t.id === id);
        if (!target) return;

        const nextStatus: TaskStatus = target.status === 'FINISHED' ? 'IN_PROGRESS' : 'FINISHED';

        try {
            const updated = await taskApi.update(id, nextStatus);
            setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        } catch {
            setError('Nu s-a putut actualiza statusul task-ului.');
        }
    }

    async function handleDeleteTask(id: number) {
        try {
            await taskApi.delete(id);
            setTasks((prev) => prev.filter((t) => t.id !== id));
        } catch {
            setError('Nu s-a putut șterge task-ul.');
        }
    }

    const visibleTasks = filter === 'ALL'
        ? tasks
        : tasks.filter((t) => t.status === filter);

    return (
        <section>
            <header className="page-header">
                <div>
                    <h1>Tasks</h1>
                    <p className="subtitle">Gestionează task-urile tale zilnice</p>
                </div>

                <div className="filter-bar">
                    {(['ALL', 'IN_PROGRESS', 'FINISHED'] as FilterOption[]).map((option) => (
                        <button
                            key={option}
                            type="button"
                            className={`filter-chip ${filter === option ? 'active' : ''}`}
                            onClick={() => setFilter(option)}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            </header>

            <TaskForm onAddTask={handleAddTask} />

            {error && <div className="alert-error">{error}</div>}

            {loading ? (
                <p className="subtitle">Se încarcă task-urile...</p>
            ) : (
                <div className="task-list">
                    {visibleTasks.length === 0 ? (
                        <p className="subtitle">Niciun task pentru filtrul selectat.</p>
                    ) : (
                        visibleTasks.map((task) => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                onToggleStatus={handleToggleStatus}
                                onDelete={handleDeleteTask}
                            />
                        ))
                    )}
                </div>
            )}
        </section>
    );
}