import { useCallback, useEffect, useState } from 'react';
import { groupApi } from './api/groupApi';
import { Sidebar, type NavTab } from './components/Sidebar';
import { useRealtimeEvents, type RealtimeEvent } from './hooks/useRealtimeEvents';
import type { GroupInvitation } from './types/group';
import type { User } from './types/user';
import { AuthView } from './views/AuthView';
import { GroupsView } from './views/GroupView';
import { ObjectivesView } from './views/ObjectivesView';
import { SettingsView, type ThemeId } from './views/SettingsView';
import { TasksView } from './views/TasksView';
import { ProfileView } from './views/ProfileView';

export function App() {
    const [activeTab, setActiveTab] = useState<NavTab>('tasks');
    const [theme, setTheme] = useState<ThemeId>(() => {
        return (localStorage.getItem('daybyday-theme') as ThemeId) || 'paper-ink';
    });

    const [token, setToken] = useState<string | null>(() => {
        return localStorage.getItem('daybyday-token');
    });

    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        const savedUser = localStorage.getItem('daybyday-user');
        const savedToken = localStorage.getItem('daybyday-token');
        return savedUser && savedToken ? (JSON.parse(savedUser) as User) : null;
    });

    const [groupIds, setGroupIds] = useState<number[]>([]);
    const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
    const [inviteToast, setInviteToast] = useState<string | null>(null);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('daybyday-theme', theme);
    }, [theme]);

    useEffect(() => {
        function handleAuthExpired() {
            setCurrentUser(null);
            setToken(null);
            setGroupIds([]);
            setLastEvent(null);
            setInviteToast(null);
            setActiveTab('tasks');
        }

        window.addEventListener('auth:expired', handleAuthExpired);
        return () => window.removeEventListener('auth:expired', handleAuthExpired);
    }, []);

    useEffect(() => {
        if (!currentUser || !token) {
            setGroupIds([]);
            return;
        }

        groupApi
            .getByUser(currentUser.id)
            .then((groups) => setGroupIds(groups.map((g) => g.id)))
            .catch(() => setGroupIds([]));
    }, [currentUser, token]);

    const handleRealtimeEvent = useCallback((event: RealtimeEvent) => {
        if (
            (event.type === 'GROUP_CREATED' ||
                event.type === 'INVITE_ACCEPTED' ||
                event.type === 'GROUP_JOINED') &&
            event.groupId
        ) {
            setGroupIds((prev) => (prev.includes(event.groupId!) ? prev : [...prev, event.groupId!]));
        }

        if (event.type === 'GROUP_LEFT' && event.groupId) {
            setGroupIds((prev) => prev.filter((id) => id !== event.groupId));
        }

        if (event.type === 'INVITE_RECEIVED') {
            const invite = event.payload as GroupInvitation;
            setInviteToast(`Ai primit o invitație în grupul "${invite.groupName}".`);
        }

        setLastEvent(event);
    }, []);

    useRealtimeEvents(currentUser?.id, token, groupIds, handleRealtimeEvent);

    function handleAuthSuccess(user: User, authToken: string) {
        setCurrentUser(user);
        setToken(authToken);
        localStorage.setItem('daybyday-user', JSON.stringify(user));
        localStorage.setItem('daybyday-token', authToken);
    }

    function handleUserUpdated(updatedUser: User) {
        setCurrentUser(updatedUser);
        localStorage.setItem('daybyday-user', JSON.stringify(updatedUser));
    }

    function handleLogout() {
        setCurrentUser(null);
        setToken(null);
        setGroupIds([]);
        setLastEvent(null);
        setInviteToast(null);
        localStorage.removeItem('daybyday-user');
        localStorage.removeItem('daybyday-token');
        setActiveTab('tasks');
    }

    if (!currentUser || !token) {
        return <AuthView onAuthSuccess={handleAuthSuccess} />;
    }

    return (
        <div className="app-layout">
            <Sidebar
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                currentUser={currentUser}
                onLogout={handleLogout}
            />

            <main className="main-content">
                {inviteToast && (
                    <div className="alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{inviteToast}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => {
                                    setInviteToast(null);
                                    setActiveTab('groups');
                                }}
                            >
                                Vezi invitația
                            </button>
                            <button type="button" className="btn-danger" onClick={() => setInviteToast(null)}>
                                ×
                            </button>
                        </div>
                    </div>
                )}

                {activeTab === 'tasks' && <TasksView userId={currentUser.id} lastEvent={lastEvent} />}
                {activeTab === 'objectives' && <ObjectivesView userId={currentUser.id} lastEvent={lastEvent} />}
                {activeTab === 'settings' && (
                    <SettingsView currentTheme={theme} onChangeTheme={setTheme} />
                )}
                {activeTab === 'groups' && <GroupsView userId={currentUser.id} lastEvent={lastEvent} />}
                {activeTab === 'profile' && (
                    <ProfileView currentUser={currentUser} onUserUpdated={handleUserUpdated} />
                )}
            </main>
        </div>
    );
}

export default App;