
import React, { useEffect, useState, useCallback } from 'react';
import AuthPage from './components/AuthPage';
import AdminApp from './components/AdminApp';
import CitizenApp from './components/CitizenApp';
import type { UserRole } from './types';
import { authApi } from './services/api';
import { clearActiveCitizenAccount } from './lib/citizenAccounts';

const SESSION_ROLE_KEY = 'ruralcare-active-role';

const App: React.FC = () => {
    const [role, setRole] = useState<UserRole | null>(() => {
        const stored = localStorage.getItem(SESSION_ROLE_KEY) as UserRole | null;
        return stored || null;
    });

    useEffect(() => {
        document.documentElement.classList.remove('dark');
        localStorage.removeItem('theme');
    }, []);

    useEffect(() => {
        if (role) {
            localStorage.setItem(SESSION_ROLE_KEY, role);
        } else {
            localStorage.removeItem(SESSION_ROLE_KEY);
        }
    }, [role]);

    const handleLoginSuccess = useCallback((nextRole: UserRole) => {
        setRole(nextRole);
    }, []);

    const handleLogout = useCallback(() => {
        authApi.logout();
        clearActiveCitizenAccount();
        setRole(null);
    }, []);

    if (!role) {
        return <AuthPage onLoginSuccess={handleLoginSuccess} />;
    }

    if (role === 'admin') {
        return <AdminApp onLogout={handleLogout} />;
    }

    return <CitizenApp onLogout={handleLogout} />;
};

export default App;
