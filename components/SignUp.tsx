
import React, { useState } from 'react';
import type { UserRole } from '../types';

interface SignUpProps {
  role: UserRole;
  onSignUp: (name: string, email: string, pass: string, phone?: string) => Promise<void>;
  onSwitchToLogin: () => void;
  error?: string | null;
}

const roleCopy: Record<UserRole, { title: string; subtitle: string; cta: string; helper: string }> = {
  admin: {
    title: 'Admin Onboarding Locked',
    subtitle: 'HQ approves admin access manually.',
    cta: 'Request Admin Access',
    helper: 'Already verified?',
  },
  citizen: {
    title: 'Register My Health ID',
    subtitle: 'Link your phone to access care plans & tele-consults.',
    cta: 'Register Account',
    helper: 'Already registered?',
  },
};

const SignUp: React.FC<SignUpProps> = ({ role, onSignUp, onSwitchToLogin, error: externalError }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await onSignUp(name, email, password, phone);
    } catch (err: any) {
      setError(err?.message || 'Unable to create account right now.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const inputStyles = "w-full p-3 bg-gray-100 dark:bg-gray-700/50 border-b-2 border-gray-300 dark:border-gray-600 rounded-t-lg focus:outline-none focus:ring-0 focus:border-sky-500 transition-colors";


  return (
    <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-2xl shadow-xl dark:bg-gray-800 transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale">
      <h1 className="text-3xl font-bold text-center text-gray-900 dark:text-white">
        {roleCopy[role].title}
      </h1>
      <p className="text-center text-gray-500 dark:text-gray-400">{roleCopy[role].subtitle}</p>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="name"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Your name
          </label>
          <input
            type="text"
            name="name"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputStyles}
            placeholder="John Doe"
            required
          />
        </div>
        <div>
          <label
            htmlFor="email"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Your email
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
            htmlFor="phone"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Phone number
          </label>
          <input
            type="tel"
            name="phone"
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputStyles}
            placeholder="+91 98765 43210"
            required={role === 'citizen'}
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
        <div>
          <label
            htmlFor="confirm-password"
            className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Confirm password
          </label>
          <input
            type="password"
            name="confirm-password"
            id="confirm-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className={inputStyles}
            required
          />
        </div>
        {(error || externalError) && <p className="text-sm text-center text-red-500">{error || externalError}</p>}
        {role === 'admin' && (
          <div className="rounded-xl border border-amber-300/40 bg-amber-100/20 text-amber-900 dark:text-amber-200 text-sm p-3">
            Admin enrollment is restricted. Please contact the HQ security desk to provision your access.
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading || role !== 'citizen'}
          className="w-full text-white bg-sky-600 hover:bg-sky-700 focus:ring-4 focus:outline-none focus:ring-sky-300 font-medium rounded-lg text-sm px-5 py-3 text-center dark:bg-sky-500 dark:hover:bg-sky-600 dark:focus:ring-sky-800 disabled:bg-sky-300 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-md hover:shadow-lg active:scale-95"
        >
           {isLoading && (
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          {isLoading ? 'Submitting...' : roleCopy[role].cta}
        </button>
        <div className="text-sm font-medium text-center text-gray-500 dark:text-gray-400">
          {roleCopy[role].helper}{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-sky-700 hover:underline dark:text-sky-500 font-semibold"
          >
            Login here
          </button>
        </div>
      </form>
    </div>
  );
};

export default SignUp;
