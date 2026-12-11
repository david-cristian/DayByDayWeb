import { useState, type FormEvent } from 'react';

interface TaskFormProps {
    onAddTask: (title: string, description: string, dueDate: string) => void;
}

export function TaskForm({ onAddTask }: TaskFormProps) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [dueDate, setDueDate] = useState('2026-12-15T18:00');

    function handleSubmit(e: FormEvent) {
        e.preventDefault(); // Oprește reîncărcarea paginii (comportamentul clasic HTML)
        if (!title.trim()) return;

        onAddTask(title.trim(), description.trim(), dueDate);
        setTitle('');
        setDescription('');
    }

    return (
        <form className="task-form" onSubmit={handleSubmit}>
            <input
                type="text"
                placeholder="Titlu task nou..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
            />
            <input
                type="text"
                placeholder="Descriere (opțional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
            />
            <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
            />
            <button type="submit" className="btn-primary">
                Add Task
            </button>
        </form>
    );
}