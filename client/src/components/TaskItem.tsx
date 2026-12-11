import type { Task } from '../types/task';

interface TaskItemProps {
    task: Task;
    onToggleStatus: (id: number) => void;
    onDelete: (id: number) => void;
}

export function TaskItem({ task, onToggleStatus, onDelete }: TaskItemProps) {
    const isDone = task.status === 'FINISHED';

    return (
        <div className={`task-card ${isDone ? 'done' : ''}`}>
            <div className="task-left">
                <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => onToggleStatus(task.id)}
                />
                <div>
                    <h3 className="task-title">{task.title}</h3>
                    {task.description && <p className="task-desc">{task.description}</p>}
                    <span className="task-meta">Due: {task.dueDate.replace('T', ' ')}</span>
                </div>
            </div>

            <div className="task-actions">
                <span className="badge">{task.status}</span>
                <button
                    type="button"
                    className="btn-danger"
                    onClick={() => onDelete(task.id)}
                >
                    Delete
                </button>
            </div>
        </div>
    );
}