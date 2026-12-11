import { useState, type FormEvent } from 'react';
import { authApi } from '../api/authApi';
import type { User } from '../types/user';

interface AuthViewProps {
    onAuthSuccess: (user: User, token: string) => void;
}

export function AuthView({ onAuthSuccess }: AuthViewProps) {
    const [isRegisterMode, setIsRegisterMode] = useState(false);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const authData = isRegisterMode
                ? await authApi.register({ username, password, firstName, lastName, email })
                : await authApi.login({ username, password });

            onAuthSuccess(authData.user, authData.token);
        } catch (err: unknown) {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Autentificarea a eșuat. Verifică datele introduse.';
            setError(message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>DayByDay+</h1>
                    <p className="subtitle">
                        {isRegisterMode
                            ? 'Creează un cont nou pentru workspace-ul tău'
                            : 'Intră în cont pentru a-ți gestiona task-urile'}
                    </p>
                </div>

                <div className="auth-tabs">
                    <button
                        type="button"
                        className={`filter-chip ${!isRegisterMode ? 'active' : ''}`}
                        onClick={() => {
                            setIsRegisterMode(false);
                            setError(null);
                        }}
                    >
                        Login
                    </button>
                    <button
                        type="button"
                        className={`filter-chip ${isRegisterMode ? 'active' : ''}`}
                        onClick={() => {
                            setIsRegisterMode(true);
                            setError(null);
                        }}
                    >
                        Register
                    </button>
                </div>

                {error && <div className="alert-error">{error}</div>}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <label className="field-group">
                        <span>Username</span>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </label>

                    {isRegisterMode && (
                        <>
                            <div className="field-row">
                                <label className="field-group">
                                    <span>First Name</span>
                                    <input
                                        type="text"
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                        required
                                    />
                                </label>
                                <label className="field-group">
                                    <span>Last Name</span>
                                    <input
                                        type="text"
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                        required
                                    />
                                </label>
                            </div>

                            <label className="field-group">
                                <span>Email</span>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </label>
                        </>
                    )}

                    <label className="field-group">
                        <span>Password</span>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </label>

                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Se procesează...' : isRegisterMode ? 'Create Account' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
}