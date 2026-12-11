export type ThemeId = 'paper-ink' | 'oat-linen' | 'rose-studio' | 'midnight-tide';

interface ThemeOption {
    id: ThemeId;
    name: string;
    description: string;
    swatches: [string, string, string];
}

const THEMES: ThemeOption[] = [
    {
        id: 'paper-ink',
        name: 'Paper & ink',
        description: 'Contrast ridicat, minimalist, inspirat de hârtie curată.',
        swatches: ['#fafaf9', '#ffffff', '#18181b'],
    },
    {
        id: 'oat-linen',
        name: 'Oat & linen',
        description: 'Tonuri calde, naturale, odihnitoare pentru ochi.',
        swatches: ['#f6f1ea', '#fcf9f5', '#5c4938'],
    },
    {
        id: 'rose-studio',
        name: 'Rose studio',
        description: 'Paletă editorială discretă cu accente burgundy.',
        swatches: ['#fbf4f5', '#ffffff', '#9f4a5c'],
    },
    {
        id: 'midnight-tide',
        name: 'Midnight tide',
        description: 'Mod întunecat profund cu accente cyan.',
        swatches: ['#0f172a', '#1e293b', '#38bdf8'],
    },
];

interface SettingsViewProps {
    currentTheme: ThemeId;
    onChangeTheme: (theme: ThemeId) => void;
}

export function SettingsView({ currentTheme, onChangeTheme }: SettingsViewProps) {
    return (
        <section>
            <header className="page-header">
                <div>
                    <h1>Settings</h1>
                    <p className="subtitle">Appearance & account preferences</p>
                </div>
            </header>

            <h2 className="section-title">Theme</h2>
            <div className="theme-grid">
                {THEMES.map((theme) => {
                    const isSelected = currentTheme === theme.id;
                    return (
                        <button
                            key={theme.id}
                            type="button"
                            className={`theme-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => onChangeTheme(theme.id)}
                        >
                            <div className="swatch-row">
                                {theme.swatches.map((hex) => (
                                    <span key={hex} className="swatch" style={{ backgroundColor: hex }} />
                                ))}
                            </div>
                            <h3>{theme.name}</h3>
                            <p className="subtitle">{theme.description}</p>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}