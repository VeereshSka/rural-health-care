import React, { useState } from 'react';
import Login from './Login';
import SignUp from './SignUp';

interface AuthPageProps {
  onLoginSuccess: () => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess }) => {
  const [isLoginView, setIsLoginView] = useState(true);

  const switchToSignUp = () => setIsLoginView(false);
  const switchToLogin = () => setIsLoginView(true);

  const handleLogin = (email: string, pass: string) => {
    // Mock login logic
    console.log('Logging in with:', email, pass);
    onLoginSuccess();
  };

  const handleSignUp = (name: string, email: string, pass: string) => {
    // Mock signup logic
    console.log('Signing up with:', name, email, pass);
    // Automatically log in after signup
    onLoginSuccess();
  };


  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-sky-100 to-white dark:from-sky-900/50 dark:to-gray-950 opacity-50"></div>
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 rounded-full bg-sky-500/10 dark:bg-sky-500/5 filter blur-3xl"></div>
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 rounded-full bg-blue-500/10 dark:bg-blue-500/5 filter blur-3xl"></div>

      <div className="relative z-10 flex flex-col items-center mb-8 text-center">
        <h1 className="font-display text-5xl font-extrabold text-gray-800 dark:text-white drop-shadow-sm">RuralCare</h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg mt-2">Your Partner in Rural Health Management</p>
      </div>
      <div className="relative z-10 w-full max-w-md">
        {isLoginView ? (
          <Login onLogin={handleLogin} onSwitchToSignUp={switchToSignUp} />
        ) : (
          <SignUp onSignUp={handleSignUp} onSwitchToLogin={switchToLogin} />
        )}
      </div>
    </div>
  );
};

export default AuthPage;