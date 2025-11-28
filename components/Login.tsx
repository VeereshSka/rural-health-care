
import React, { useState } from 'react';
import type { UserRole } from '../types';

interface LoginProps {
  role: UserRole;
  onLogin: (email: string, pass: string, role: UserRole) => Promise<void>;
  onSwitchToSignUp: () => void;
  error?: string | null;
}

const roleCopy: Record<UserRole, { eyebrow: string; title: string; subtitle: string }> = {
  admin: {
    eyebrow: 'Admin Console',
    title: 'Admin Login',
    subtitle: 'Secure access to mission control',
  },
  citizen: {
    eyebrow: 'Village User',
    title: 'My Health Account',
    subtitle: 'Access your care plan and appointments',
  },
};

const Login: React.FC<LoginProps> = ({ role, onLogin, onSwitchToSignUp, error }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onLogin(email, password, role);
    } catch {
      // Error state handled by parent, just stop loading indicator
    } finally {
      setIsLoading(false);
    }
  };
  
  const inputStyles = "w-full p-3 bg-gray-100 dark:bg-gray-700/50 border-b-2 border-gray-300 dark:border-gray-600 rounded-t-lg focus:outline-none focus:ring-0 focus:border-sky-500 transition-colors";

  return (
    <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-2xl shadow-xl dark:bg-gray-800 transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-[0.3em] uppercase text-gray-400">{roleCopy[role].eyebrow}</p>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{roleCopy[role].title}</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{roleCopy[role].subtitle}</p>
      </div>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="email"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Email Address
          </label>
          <input
            type="email"
            name="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputStyles}
            placeholder="name@company.com"
            required
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Password
          </label>
          <input
            type="password"
            name="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputStyles}
            required
          />
        </div>
        {error && (
          <div className="text-sm text-center text-red-600 bg-red-50 rounded-xl py-2 border border-red-100">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full text-white bg-sky-600 hover:bg-sky-700 focus:ring-4 focus:outline-none focus:ring-sky-300 font-medium rounded-lg text-sm px-5 py-3 text-center dark:bg-sky-500 dark:hover:bg-sky-600 dark:focus:ring-sky-800 disabled:bg-sky-300 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-md hover:shadow-lg active:scale-95"
        >
          {isLoading && (
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          {isLoading ? 'Signing In...' : 'Sign In'}
        </button>
        {role === 'citizen' ? (
          <div className="text-sm font-medium text-center text-gray-500 dark:text-gray-400">
            First time here?{' '}
            <button
              type="button"
              onClick={onSwitchToSignUp}
              className="text-sky-700 hover:underline dark:text-sky-500 font-semibold"
            >
              Register your health ID
            </button>
          </div>
        ) : (
          <div className="text-sm font-medium text-center text-gray-500 dark:text-gray-400">
            Admin seats are invite-only. Use the credentials provided by HQ support.
          </div>
        )}
      </form>
    </div>
  );
};

export default Login;
