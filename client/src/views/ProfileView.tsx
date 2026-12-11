import { useState, type FormEvent } from 'react';
import { userApi } from '../api/userApi';
import type { User } from '../types/user';

interface ProfileViewProps {
    currentUser: User;
    onUserUpdated: (updatedUser: User) => void;
}

export function ProfileView({ currentUser, onUserUpdated }: ProfileViewProps) {
    const [firstName, setFirstName] = useState(currentUser.firstName ?? '');
    const [lastName, setLastName] = useState(currentUser.lastName ?? '');
    const [email, setEmail] = useState(currentUser.email ?? '');

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    const [profileError, setProfileError] = useState<string | null>(null);
    const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

    const initials = `${(currentUser.firstName?.[0] ?? currentUser.username[0] ?? 'U').toUpperCase()}${(
        currentUser.lastName?.[0] ?? ''
    ).toUpperCase()}`;

    async function handleSaveProfile(e: FormEvent) {
        e.preventDefault();
        setProfileError(null);
        setProfileSuccess(null);
        setSavingProfile(true);

        try {
            const updated = await userApi.updateProfile(currentUser.id, {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email.trim(),
            });
            onUserUpdated(updated);
            setProfileSuccess('Datele profilului au fost actualizate.');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setProfileError(msg || 'Nu s-au putut salva modificările.');
        } finally {
            setSavingProfile(false);
        }
    }

    async function handleChangePassword(e: FormEvent) {
        e.preventDefault();
        setPasswordError(null);
        setPasswordSuccess(null);

        if (newPassword.length < 6) {
            setPasswordError('Parola nouă trebuie să conțină cel puțin 6 caractere.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Confirmarea parolei nu coincide cu parola nouă.');
            return;
        }

        setSavingPassword(true);

        try {
            await userApi.changePassword(currentUser.id, {
                currentPassword,
                newPassword,
            });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPasswordSuccess('Parola a fost schimbată cu succes.');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setPasswordError(msg || 'Nu s-a putut schimba parola. Verifică parola curentă.');
        } finally {
            setSavingPassword(false);
        }
    }

    return (
        <section>
            <header className="page-header">
                <div>
                    <h1>Profile</h1>
                    <p className="subtitle">Gestionează datele contului și securitatea</p>
                </div>
            </header>

            <div className="profile-banner">
                <div className="profile-avatar">{initials}</div>
                <div>
                    <h2 className="profile-name">
                        {currentUser.firstName} {currentUser.lastName}
                    </h2>
                    <span className="task-meta">
                        @{currentUser.username} · User ID: #{currentUser.id}
                    </span>
                </div>
            </div>

            <div className="profile-grid">
                <div className="profile-card">
                    <h3 className="section-title">Personal Information</h3>

                    {profileError && <div className="alert-error">{profileError}</div>}
                    {profileSuccess && <div className="alert-success">{profileSuccess}</div>}

                    <form className="auth-form" onSubmit={handleSaveProfile}>
                        <label className="field-group">
                            <span>Username</span>
                            <input
                                type="text"
                                value={currentUser.username}
                                disabled
                                className="input-readonly"
                            />
                        </label>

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

                        <button type="submit" className="btn-primary" disabled={savingProfile}>
                            {savingProfile ? 'Se salvează...' : 'Save Changes'}
                        </button>
                    </form>
                </div>

                <div className="profile-card">
                    <h3 className="section-title">Change Password</h3>

                    {passwordError && <div className="alert-error">{passwordError}</div>}
                    {passwordSuccess && <div className="alert-success">{passwordSuccess}</div>}

                    <form className="auth-form" onSubmit={handleChangePassword}>
                        <label className="field-group">
                            <span>Current Password</span>
                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                            />
                        </label>

                        <label className="field-group">
                            <span>New Password</span>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                        </label>

                        <label className="field-group">
                            <span>Confirm New Password</span>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </label>

                        <button type="submit" className="btn-primary" disabled={savingPassword}>
                            {savingPassword ? 'Se actualizează...' : 'Update Password'}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}