import { useEffect, useRef, useState, type FormEvent } from 'react';
import { groupApi } from '../api/groupApi';
import type { RealtimeEvent } from '../hooks/useRealtimeEvents';
import type { Group, GroupInvitation } from '../types/group';
import type { Objective } from '../types/objective';
import type { Task } from '../types/task';

interface GroupsViewProps {
    userId: number;
    lastEvent?: RealtimeEvent | null;
}

export function GroupsView({ userId, lastEvent }: GroupsViewProps) {
    const [groups, setGroups] = useState<Group[]>([]);
    const [invitations, setInvitations] = useState<GroupInvitation[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

    const [groupName, setGroupName] = useState('');
    const [inviteeUsername, setInviteeUsername] = useState('');
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newObjectiveTitle, setNewObjectiveTitle] = useState('');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const lastProcessedRef = useRef<RealtimeEvent | null>(lastEvent ?? null);

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            setError(null);

            const [groupsRes, invitesRes] = await Promise.allSettled([
                groupApi.getByUser(userId),
                groupApi.getPendingInvites(userId),
            ]);

            if (groupsRes.status === 'fulfilled') {
                setGroups(groupsRes.value);
            } else {
                setError('Nu s-au putut încărca grupurile. Verifică ruta GET /api/groups/user/{userId}.');
            }

            if (invitesRes.status === 'fulfilled') {
                setInvitations(invitesRes.value.filter((inv) => inv.status === 'PENDING'));
            }

            setLoading(false);
        }

        loadData();
    }, [userId]);

    useEffect(() => {
        if (!lastEvent || lastEvent === lastProcessedRef.current) return;
        lastProcessedRef.current = lastEvent;

        switch (lastEvent.type) {
            case 'INVITE_RECEIVED': {
                const invite = lastEvent.payload as GroupInvitation;
                setInvitations((prev) => (prev.some((i) => i.id === invite.id) ? prev : [invite, ...prev]));
                break;
            }
            case 'INVITE_ACCEPTED': {
                const joinedGroup = lastEvent.payload as Group;
                setInvitations((prev) => prev.filter((i) => i.id !== lastEvent.entityId));
                setGroups((prev) => (prev.some((g) => g.id === joinedGroup.id) ? prev : [joinedGroup, ...prev]));
                break;
            }
            case 'INVITE_DECLINED': {
                setInvitations((prev) => prev.filter((i) => i.id !== lastEvent.entityId));
                break;
            }
            case 'GROUP_CREATED': {
                const created = lastEvent.payload as Group;
                setGroups((prev) => (prev.some((g) => g.id === created.id) ? prev : [created, ...prev]));
                break;
            }
            case 'GROUP_UPDATED': {
                const updated = lastEvent.payload as Group;
                setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
                setSelectedGroup((prev) => (prev?.id === updated.id ? updated : prev));
                break;
            }
            case 'GROUP_LEFT': {
                setGroups((prev) => prev.filter((g) => g.id !== lastEvent.groupId));
                setSelectedGroup((prev) => (prev?.id === lastEvent.groupId ? null : prev));
                break;
            }
            case 'TASK_CREATED': {
                const incoming = lastEvent.payload as Task;
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    const existing = prev.tasks ?? [];
                    if (existing.some((t) => t.id === incoming.id)) return prev;
                    return { ...prev, tasks: [incoming, ...existing] };
                });
                break;
            }
            case 'TASK_UPDATED': {
                const updated = lastEvent.payload as Task;
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    return {
                        ...prev,
                        tasks: (prev.tasks ?? []).map((t) => (t.id === updated.id ? updated : t)),
                    };
                });
                break;
            }
            case 'TASK_DELETED': {
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    return {
                        ...prev,
                        tasks: (prev.tasks ?? []).filter((t) => t.id !== lastEvent.entityId),
                    };
                });
                break;
            }
            case 'OBJECTIVE_CREATED': {
                const incoming = lastEvent.payload as Objective;
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    const existing = prev.objectives ?? [];
                    if (existing.some((o) => o.id === incoming.id)) return prev;
                    return { ...prev, objectives: [incoming, ...existing] };
                });
                break;
            }
            case 'OBJECTIVE_UPDATED': {
                const updated = lastEvent.payload as Objective;
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    return {
                        ...prev,
                        objectives: (prev.objectives ?? []).map((o) => (o.id === updated.id ? updated : o)),
                    };
                });
                break;
            }
            case 'OBJECTIVE_DELETED': {
                setSelectedGroup((prev) => {
                    if (!prev || prev.id !== lastEvent.groupId) return prev;
                    return {
                        ...prev,
                        objectives: (prev.objectives ?? []).filter((o) => o.id !== lastEvent.entityId),
                    };
                });
                break;
            }
        }
    }, [lastEvent]);

    async function handleSelectGroup(group: Group) {
        setFeedback(null);
        setError(null);

        try {
            const fresh = await groupApi.getById(group.id);
            setSelectedGroup(fresh);
        } catch {
            setSelectedGroup(group);
        }
    }

    async function handleCreateGroup(e: FormEvent) {
        e.preventDefault();
        if (!groupName.trim()) return;

        try {
            setError(null);
            const created = await groupApi.create({
                name: groupName.trim(),
                adminId: userId,
            });
            setGroups((prev) => (prev.some((g) => g.id === created.id) ? prev : [created, ...prev]));
            setGroupName('');
            setSelectedGroup(created);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Eroare la crearea grupului.');
        }
    }

    async function handleSendInvite(e: FormEvent) {
        e.preventDefault();
        const trimmedUsername = inviteeUsername.trim();
        if (!selectedGroup || !trimmedUsername) return;

        try {
            setError(null);
            setFeedback(null);
            await groupApi.sendInvite(selectedGroup.id, {
                inviterId: userId,
                inviteeUsername: trimmedUsername,
            });
            setFeedback(`Invitația a fost trimisă către @${trimmedUsername}.`);
            setInviteeUsername('');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Nu s-a putut trimite invitația. Verifică username-ul.');
        }
    }

    async function handleRespondInvite(inviteId: number, accept: boolean) {
        try {
            setError(null);
            if (accept) {
                await groupApi.acceptInvite(inviteId, userId);
                const updatedGroups = await groupApi.getByUser(userId);
                setGroups(updatedGroups);
            } else {
                await groupApi.declineInvite(inviteId, userId);
            }
            setInvitations((prev) => prev.filter((inv) => inv.id !== inviteId));
        } catch {
            setError('Eroare la procesarea invitației.');
        }
    }

    async function handleRemoveMember(groupId: number, memberId: number) {
        try {
            const updated = await groupApi.removeMember(groupId, memberId);
            if (memberId === userId) {
                setGroups((prev) => prev.filter((g) => g.id !== groupId));
                if (selectedGroup?.id === groupId) {
                    setSelectedGroup(null);
                }
            } else if (selectedGroup?.id === groupId) {
                setSelectedGroup(updated);
            }
        } catch {
            setError('Nu s-a putut elimina membrul din grup.');
        }
    }

    async function handleAddGroupTask(e: FormEvent) {
        e.preventDefault();
        if (!selectedGroup || !newTaskTitle.trim()) return;

        try {
            const created = await groupApi.addTask(selectedGroup.id, {
                title: newTaskTitle.trim(),
                description: '',
                dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 19),
                status: 'IN_PROGRESS',
                ownerId: userId,
            });
            setSelectedGroup((prev) => {
                if (!prev) return prev;
                const existing = prev.tasks ?? [];
                if (existing.some((t) => t.id === created.id)) return prev;
                return { ...prev, tasks: [created, ...existing] };
            });
            setNewTaskTitle('');
        } catch {
            setError('Nu s-a putut adăuga task-ul în grup.');
        }
    }

    async function handleRemoveGroupTask(taskId: number) {
        if (!selectedGroup) return;

        try {
            await groupApi.removeTask(selectedGroup.id, taskId);
            setSelectedGroup((prev) =>
                prev
                    ? { ...prev, tasks: (prev.tasks ?? []).filter((t) => t.id !== taskId) }
                    : prev
            );
        } catch {
            setError('Nu s-a putut șterge task-ul din grup.');
        }
    }

    async function handleAddGroupObjective(e: FormEvent) {
        e.preventDefault();
        if (!selectedGroup || !newObjectiveTitle.trim()) return;

        try {
            const created = await groupApi.addObjective(selectedGroup.id, {
                title: newObjectiveTitle.trim(),
                status: 'IN_PROGRESS',
                ownerId: userId,
            });
            setSelectedGroup((prev) => {
                if (!prev) return prev;
                const existing = prev.objectives ?? [];
                if (existing.some((o) => o.id === created.id)) return prev;
                return { ...prev, objectives: [created, ...existing] };
            });
            setNewObjectiveTitle('');
        } catch {
            setError('Nu s-a putut adăuga obiectivul în grup.');
        }
    }

    async function handleRemoveGroupObjective(objectiveId: number) {
        if (!selectedGroup) return;

        try {
            await groupApi.removeObjective(selectedGroup.id, objectiveId);
            setSelectedGroup((prev) =>
                prev
                    ? { ...prev, objectives: (prev.objectives ?? []).filter((o) => o.id !== objectiveId) }
                    : prev
            );
        } catch {
            setError('Nu s-a putut șterge obiectivul din grup.');
        }
    }

    return (
        <section>
            <header className="page-header">
                <div>
                    <h1>My Groups</h1>
                    <p className="subtitle">Colaborează în echipe și gestionează invitațiile</p>
                </div>
            </header>

            {error && <div className="alert-error">{error}</div>}
            {feedback && <div className="alert-success">{feedback}</div>}

            {invitations.length > 0 && (
                <div className="invites-panel">
                    <h2 className="section-title">Pending Invitations ({invitations.length})</h2>
                    <div className="task-list">
                        {invitations.map((inv) => (
                            <div key={inv.id} className="task-card">
                                <div>
                                    <h3 className="task-title">{inv.groupName}</h3>
                                    {inv.inviterUsername && (
                                        <span className="task-meta">Invitat de @{inv.inviterUsername}</span>
                                    )}
                                </div>
                                <div className="task-actions">
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={() => handleRespondInvite(inv.id, true)}
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-danger"
                                        onClick={() => handleRespondInvite(inv.id, false)}
                                    >
                                        Decline
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <form className="task-form" onSubmit={handleCreateGroup}>
                <input
                    type="text"
                    placeholder="Nume grup nou..."
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    required
                />
                <button type="submit" className="btn-primary">Create Group</button>
            </form>

            {loading ? (
                <p className="subtitle">Se încarcă grupurile...</p>
            ) : (
                <div className="groups-grid">
                    <div className="task-list">
                        {groups.length === 0 ? (
                            <p className="subtitle">Nu faci parte din niciun grup momentan.</p>
                        ) : (
                            groups.map((group) => {
                                const isSelected = selectedGroup?.id === group.id;
                                return (
                                    <div
                                        key={group.id}
                                        className={`task-card group-card ${isSelected ? 'selected' : ''}`}
                                        onClick={() => handleSelectGroup(group)}
                                    >
                                        <div>
                                            <h3 className="task-title">{group.name}</h3>
                                            <span className="task-meta">Group ID: {group.id}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-danger"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveMember(group.id, userId);
                                            }}
                                        >
                                            Leave
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {selectedGroup && (
                        <div className="group-detail-card">
                            <h2>{selectedGroup.name}</h2>

                            <form className="invite-form" onSubmit={handleSendInvite}>
                                <input
                                    type="text"
                                    placeholder="Username de invitat..."
                                    value={inviteeUsername}
                                    onChange={(e) => setInviteeUsername(e.target.value)}
                                    required
                                />
                                <button type="submit" className="btn-primary">Invite</button>
                            </form>

                            <h3 className="section-title">Members ({selectedGroup.members?.length ?? 0})</h3>
                            <div className="member-list">
                                {(selectedGroup.members ?? []).map((m) => (
                                    <span key={m.id} className="badge member-chip">
                                        @{m.username}
                                        {m.id !== userId && (
                                            <button
                                                type="button"
                                                className="chip-remove"
                                                onClick={() => handleRemoveMember(selectedGroup.id, m.id)}
                                                title="Elimină membru"
                                            >
                                                ×
                                            </button>
                                        )}
                                    </span>
                                ))}
                            </div>

                            <div className="group-subsection">
                                <h3 className="section-title">Group Tasks ({selectedGroup.tasks?.length ?? 0})</h3>
                                <form className="invite-form" onSubmit={handleAddGroupTask}>
                                    <input
                                        type="text"
                                        placeholder="Task nou în grup..."
                                        value={newTaskTitle}
                                        onChange={(e) => setNewTaskTitle(e.target.value)}
                                    />
                                    <button type="submit" className="btn-primary">Add</button>
                                </form>
                                <div className="mini-list">
                                    {(selectedGroup.tasks ?? []).map((t) => (
                                        <div key={t.id} className="mini-row">
                                            <span>{t.title}</span>
                                            <button
                                                type="button"
                                                className="btn-danger"
                                                onClick={() => handleRemoveGroupTask(t.id)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="group-subsection">
                                <h3 className="section-title">Group Objectives ({selectedGroup.objectives?.length ?? 0})</h3>
                                <form className="invite-form" onSubmit={handleAddGroupObjective}>
                                    <input
                                        type="text"
                                        placeholder="Obiectiv nou în grup..."
                                        value={newObjectiveTitle}
                                        onChange={(e) => setNewObjectiveTitle(e.target.value)}
                                    />
                                    <button type="submit" className="btn-primary">Add</button>
                                </form>
                                <div className="mini-list">
                                    {(selectedGroup.objectives ?? []).map((o) => (
                                        <div key={o.id} className="mini-row">
                                            <span>{o.title}</span>
                                            <button
                                                type="button"
                                                className="btn-danger"
                                                onClick={() => handleRemoveGroupObjective(o.id)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}