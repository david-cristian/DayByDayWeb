import type { User } from '../types/user';

export type NavTab = 'tasks' | 'objectives' | 'groups' | 'profile' | 'settings';

interface SidebarProps {
    activeTab: NavTab;
    onSelectTab: (tab: NavTab) => void;
    currentUser: User;
    onLogout: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
    { id: 'tasks', label: 'Tasks' },
    { id: 'objectives', label: 'Objectives' },
    { id: 'groups', label: 'My Groups' },
    { id: 'profile', label: 'Profile' },
    { id: 'settings', label: 'Settings' },
];

export function Sidebar({ activeTab, onSelectTab, currentUser, onLogout }: SidebarProps) {
    return (
        <aside className="sidebar">
            <div>
                <div className="brand">
                    <h2>DayByDay+</h2>
                    <span className="subtitle">@{currentUser.username} (ID: {currentUser.id})</span>
                </div>

                <nav className="nav-list">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                            onClick={() => onSelectTab(item.id)}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>
            </div>

            <button type="button" className="btn-danger logout-btn" onClick={onLogout}>
                Log out
            </button>
        </aside>
    );
}