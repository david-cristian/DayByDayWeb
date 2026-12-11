import { useEffect, useRef, useState, type FormEvent } from 'react';
import { objectiveApi } from '../api/objectiveApi';
import type { RealtimeEvent } from '../hooks/useRealtimeEvents';
import type { Objective } from '../types/objective';
import type { TaskStatus } from '../types/task';

interface ObjectivesViewProps {
    userId: number;
    lastEvent?: RealtimeEvent | null;
}

export function ObjectivesView({ userId, lastEvent }: ObjectivesViewProps) {
    const [objectives, setObjectives] = useState<Objective[]>([]);
    const [title, setTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const lastProcessedRef = useRef<RealtimeEvent | null>(lastEvent ?? null);

    useEffect(() => {
        async function loadObjectives() {
            try {
                setLoading(true);
                setError(null);
                const data = await objectiveApi.getAll();
                setObjectives(data);
            } catch {
                setError('Nu s-au putut încărca obiectivele din server.');
            } finally {
                setLoading(false);
            }
        }

        loadObjectives();
    }, []);

    useEffect(() => {
        if (!lastEvent || lastEvent === lastProcessedRef.current) return;
        lastProcessedRef.current = lastEvent;

        if (lastEvent.groupId != null) return;

        if (lastEvent.type === 'OBJECTIVE_CREATED') {
            const incoming = lastEvent.payload as Objective;
            setObjectives((prev) => (prev.some((o) => o.id === incoming.id) ? prev : [incoming, ...prev]));
        } else if (lastEvent.type === 'OBJECTIVE_UPDATED') {
            const updated = lastEvent.payload as Objective;
            setObjectives((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        } else if (lastEvent.type === 'OBJECTIVE_DELETED') {
            setObjectives((prev) => prev.filter((o) => o.id !== lastEvent.entityId));
        }
    }, [lastEvent]);

    const completedCount = objectives.filter((o) => o.status === 'FINISHED').length;
    const progressPercent = objectives.length === 0
        ? 0
        : Math.round((completedCount / objectives.length) * 100);

    async function handleAddObjective(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;

        try {
            setError(null);
            const created = await objectiveApi.create({
                title: title.trim(),
                status: 'IN_PROGRESS',
                ownerId: userId,
            });
            setObjectives((prev) => (prev.some((o) => o.id === created.id) ? prev : [created, ...prev]));
            setTitle('');
        } catch {
            setError('Eroare la salvarea obiectivului în baza de date.');
        }
    }

    async function toggleObjective(target: Objective) {
        const nextStatus: TaskStatus = target.status === 'FINISHED' ? 'IN_PROGRESS' : 'FINISHED';

        try {
            const updated = await objectiveApi.update(target.id, nextStatus);
            setObjectives((prev) =>
                prev.map((obj) => (obj.id === target.id ? updated : obj))
            );
        } catch {
            setError('Nu s-a putut actualiza obiectivul.');
        }
    }

    async function deleteObjective(id: number) {
        try {
            await objectiveApi.delete(id);
            setObjectives((prev) => prev.filter((obj) => obj.id !== id));
        } catch {
            setError('Nu s-a putut șterge obiectivul.');
        }
    }

    return (
        <section>
            <header className="page-header">
                <div>
                    <h1>Objectives</h1>
                    <p className="subtitle">Monthly focus · {completedCount} din {objectives.length} atinse</p>
                </div>
            </header>

            <div className="progress-card">
                <div className="progress-header">
                    <span>Progres lunar</span>
                    <strong>{progressPercent}%</strong>
                </div>
                <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
                </div>
            </div>

            <form className="task-form" onSubmit={handleAddObjective}>
                <input
                    type="text"
                    placeholder="Adaugă un obiectiv nou pentru luna aceasta..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                />
                <button type="submit" className="btn-primary">Add Objective</button>
            </form>

            {error && <div className="alert-error">{error}</div>}

            {loading ? (
                <p className="subtitle">Se încarcă obiectivele...</p>
            ) : (
                <div className="task-list">
                    {objectives.map((obj) => {
                        const isDone = obj.status === 'FINISHED';

                        return (
                            <div key={obj.id} className={`task-card ${isDone ? 'done' : ''}`}>
                                <div className="task-left">
                                    <input
                                        type="checkbox"
                                        checked={isDone}
                                        onChange={() => toggleObjective(obj)}
                                    />
                                    <div>
                                        <h3 className="task-title">{obj.title}</h3>
                                        {obj.targetDate && <span className="task-meta">Target: {obj.targetDate}</span>}
                                    </div>
                                </div>
                                <button type="button" className="btn-danger" onClick={() => deleteObjective(obj.id)}>
                                    Delete
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}