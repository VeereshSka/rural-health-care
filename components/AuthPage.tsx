import React, { useState } from 'react';
import Login from './Login';
import SignUp from './SignUp';
import type { CitizenAccount, UserRole } from '../types';
import { authApi } from '../services/api';
import { addCitizenAccount, findCitizenAccountByEmail, setActiveCitizenAccount } from '../lib/citizenAccounts';

interface AuthPageProps {
  onLoginSuccess: (role: UserRole) => void;
}

const roleCards: Record<UserRole, { title: string; description: string; meta: string }> = {
  citizen: {
    title: 'Village User',
    description: 'My care plan, offline-ready services, pharmacy cashbacks',
    meta: 'Citizen Portal',
  },
  admin: {
    title: 'District Admin',
    description: 'Doctors, pharmacies, KPIs, dispatch',
    meta: 'HQ Access',
  },
};

const buildCitizenAccount = (payload: Partial<CitizenAccount> & { email: string; name?: string }): CitizenAccount => {
  const existing = findCitizenAccountByEmail(payload.email);
  const fallbackId = existing?.id ?? payload.id ?? `CIT-${Date.now()}`;
  const now = new Date().toISOString();
  const normalizedEmail = payload.email.trim();
  const derivedName = payload.name || existing?.name || normalizedEmail.split('@')[0] || 'Citizen User';

  return addCitizenAccount({
    id: fallbackId,
    name: derivedName,
    email: normalizedEmail,
    phone: payload.phone ?? existing?.phone,
    createdAt: existing?.createdAt ?? payload.createdAt ?? now,
    village: payload.village ?? existing?.village ?? 'Kundadri',
    district: payload.district ?? existing?.district ?? 'Shivamogga',
    householdId: payload.householdId ?? existing?.householdId ?? `HH-${fallbackId.slice(-4)}`,
    insuranceId: payload.insuranceId ?? existing?.insuranceId,
    preferredFacility: payload.preferredFacility ?? existing?.preferredFacility ?? 'Thirthahalli CHC',
    latitude: payload.latitude ?? existing?.latitude,
    longitude: payload.longitude ?? existing?.longitude,
  });
};

const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [activeRole, setActiveRole] = useState<UserRole>('citizen');
  const [error, setError] = useState<string | null>(null);

  const switchToSignUp = () => {
    if (activeRole !== 'citizen') {
      setError('Admin accounts are issued centrally. Use the credentials shared by HQ.');
      return;
    }
    setError(null);
    setIsLoginView(false);
  };
  const switchToLogin = () => {
    setError(null);
    setIsLoginView(true);
  };

  const handleRoleToggle = (role: UserRole) => {
    setError(null);
    setActiveRole(role);
    setIsLoginView(true);
  };

  const handleLogin = async (email: string, pass: string, role: UserRole) => {
    try {
      setError(null);
      if (role === 'admin') {
        const normalizedEmail = email.trim().toLowerCase();
        const isDemoAdmin = normalizedEmail === 'admin@ruralcare.org' && pass === 'admin123';
        if (!isDemoAdmin) {
          throw new Error('Use admin@ruralcare.org / admin123 for admin access.');
        }
        localStorage.setItem('authToken', 'demo-admin-token');
      } else {
        let activeAccount: CitizenAccount | null = null;
        try {
          const response = await authApi.login(email, pass);
          const user = response?.user ?? {};
          activeAccount = buildCitizenAccount({
            id: user.citizenId || user.id?.toString?.() || undefined,
            name: user.name,
            email: user.email ?? email,
            phone: user.phone,
            village: user.village,
            district: user.district,
            householdId: user.householdId,
            preferredFacility: user.preferredFacility,
            insuranceId: user.insuranceId,
            latitude: user.latitude,
            longitude: user.longitude,
          });
        } catch (apiError) {
          console.warn('Backend login failed, using fallback token.', apiError);
          localStorage.setItem('authToken', 'demo-citizen-token');
          activeAccount = buildCitizenAccount({
            email,
            name: email.trim().split('@')[0],
            phone: undefined,
          });
        }
        if (activeAccount) {
          setActiveCitizenAccount(activeAccount);
        }
      }
      onLoginSuccess(role);
    } catch (err: any) {
      const message = err?.message || 'Unable to login. Please verify your credentials.';
      setError(message);
      throw err;
    }
  };

  const handleSignUp = async (name: string, email: string, pass: string, phone?: string) => {
    if (activeRole !== 'citizen') {
      setError('Only citizens can self-register. Please contact HQ for admin access.');
      return;
    }
    try {
      setError(null);
      await authApi.register({ name, email, password: pass, phone });
    } catch (err) {
      console.warn('Registration fallback triggered', err);
      // Allow offline demos to proceed even if backend is unavailable
    }

    const stored = buildCitizenAccount({
      id: `CIT-${Date.now()}`,
      name,
      email,
      phone,
      createdAt: new Date().toISOString(),
    });
    setActiveCitizenAccount(stored);

    localStorage.setItem('authToken', 'demo-citizen-token');
    setError(null);
    onLoginSuccess('citizen');
  };

  return (
    <div className="min-h-screen bg-[#050917] text-white flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(14,165,233,0.35), transparent 35%), radial-gradient(circle at 80% 0%, rgba(168,85,247,0.35), transparent 40%)' }}></div>
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
        <div className="space-y-6">
          <p className="text-sm uppercase tracking-[0.7em] text-sky-300">RuralCare Suite</p>
          <h1 className="font-display text-5xl font-extrabold leading-tight">One platform for citizens and command.</h1>
          <p className="text-white/70 text-lg">Rural families get a self-serve portal while district HQ keeps a live view of every clinic.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(['citizen', 'admin'] as UserRole[]).map((role) => (
              <button
                key={role}
                onClick={() => handleRoleToggle(role)}
                className={`rounded-2xl border px-4 py-4 text-left transition-all ${
                  activeRole === role
                    ? 'border-sky-400 bg-sky-400/20 text-white shadow-lg shadow-sky-500/20'
                    : 'border-white/15 text-white/70 hover:border-sky-300/60'
                }`}
              >
                <p className="text-xs uppercase tracking-[0.4em]">{roleCards[role].meta}</p>
                <p className="text-xl font-semibold mt-1">{roleCards[role].title}</p>
                <p className="text-sm text-white/60 mt-1">{roleCards[role].description}</p>
              </button>
            ))}
          </div>
        </div>
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/30 to-purple-500/30 blur-3xl"></div>
          <div className="relative">
            {isLoginView ? (
              <Login role={activeRole} onLogin={handleLogin} onSwitchToSignUp={switchToSignUp} error={error} />
            ) : (
              <SignUp role={activeRole} onSignUp={handleSignUp} onSwitchToLogin={switchToLogin} error={error} />
            )}
            {isLoginView ? (
              activeRole === 'citizen' ? (
                <button
                  onClick={switchToSignUp}
                  className="mt-4 text-sm text-white/60 hover:text-white transition-colors"
                >
                  Need to register this account? Sign up
                </button>
              ) : (
                <p className="mt-4 text-sm text-white/60">
                  Admin accounts are provisioned by HQ. Use the secure credentials shared with you.
                </p>
              )
            ) : (
              <button
                onClick={switchToLogin}
                className="mt-4 text-sm text-white/60 hover:text-white transition-colors"
              >
                Already have an account? Back to login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;