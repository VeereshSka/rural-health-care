import React, { useState, useRef, useEffect } from 'react';
import type { Profile } from '../types';

interface HeaderProps {
  title: string;
  profile: Profile;
  userLocation: string | null;
  onUpdateLocation: () => void;
  onSetLocationManually: (city: string) => void;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, profile, userLocation, onUpdateLocation, onSetLocationManually, onLogout }) => {
  const [isLocationMenuOpen, setIsLocationMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const locationMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationMenuRef.current && !locationMenuRef.current.contains(event.target as Node)) {
        setIsLocationMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSetManualLocation = () => {
    const city = window.prompt("Enter your city name:", userLocation || "");
    if (city) {
        onSetLocationManually(city);
    }
    setIsLocationMenuOpen(false);
  };

  const handleUpdateCurrentLocation = () => {
    onUpdateLocation();
    setIsLocationMenuOpen(false);
  }

  return (
    <header className="relative flex items-center justify-between h-20 px-6 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 z-10">
      {/* Background Gradient Accent */}
      <div className="absolute inset-0 bg-gradient-to-r from-sky-500/5 via-purple-500/5 to-pink-500/5 pointer-events-none"></div>
      
      {/* Title Section */}
      <div className="relative">
        <h2 className="text-2xl md:text-3xl font-bold font-display bg-gradient-to-r from-gray-800 via-gray-700 to-gray-600 dark:from-white dark:via-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
          {title}
        </h2>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 animate-pulse"></div>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            System Active • {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Right Section */}
      <div className="relative flex items-center gap-2 md:gap-4">
        {/* Location Badge */}
        {userLocation && (
          <div className="relative hidden sm:block" ref={locationMenuRef}>
            <button 
              onClick={() => setIsLocationMenuOpen(!isLocationMenuOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500/10 to-purple-500/10 hover:from-sky-500/20 hover:to-purple-500/20 border border-sky-500/20 rounded-xl transition-all duration-300 group"
              aria-haspopup="true"
              aria-expanded={isLocationMenuOpen}
            >
              <div className="relative">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-sky-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full border border-white dark:border-gray-900"></div>
              </div>
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{userLocation}</span>
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-gray-400 transition-transform duration-300 ${isLocationMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            
            {isLocationMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-xl shadow-2xl shadow-black/10 dark:shadow-black/30 py-2 ring-1 ring-black/5 dark:ring-white/10 z-50 animate-slide-up" role="menu">
                <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Location Settings</p>
                </div>
                <a href="#" onClick={(e) => { e.preventDefault(); handleUpdateCurrentLocation(); }} className="flex items-center px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gradient-to-r hover:from-sky-500/10 hover:to-purple-500/10 transition-all" role="menuitem">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-500 flex items-center justify-center mr-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                  </div>
                  <span className="font-medium">Use Current Location</span>
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); handleSetManualLocation(); }} className="flex items-center px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gradient-to-r hover:from-purple-500/10 hover:to-pink-500/10 transition-all" role="menuitem">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mr-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                  </div>
                  <span className="font-medium">Set Manually</span>
                </a>
              </div>
            )}
          </div>
        )}

        {/* Logout */}
        <button
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-gray-900 to-gray-700 text-white font-semibold shadow-lg shadow-gray-900/20 hover:-translate-y-0.5 transition-all"
        >
          Logout
        </button>

        {/* Notifications */}
        <button className="relative p-2.5 rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 border border-gray-200/50 dark:border-gray-700/50 hover:shadow-lg hover:shadow-sky-500/10 transition-all duration-300 group">
          <svg className="h-5 w-5 text-gray-600 dark:text-gray-300 group-hover:text-sky-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1.5 right-1.5 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-gradient-to-br from-red-500 to-pink-500"></span>
          </span>
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-700">
          <div className="relative group">
            {profile.avatarUrl && profile.avatarUrl.startsWith('data:') ? (
              <img
                className="h-11 w-11 rounded-xl object-cover ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-900 ring-sky-500/50 group-hover:ring-sky-500 transition-all"
                src={profile.avatarUrl}
                alt="User avatar"
              />
            ) : (
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-500 via-purple-500 to-pink-500 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-900 ring-sky-500/50 group-hover:ring-sky-500 flex items-center justify-center transition-all shadow-lg shadow-sky-500/20">
                <span className="text-lg font-bold text-white">{profile.name?.charAt(0)?.toUpperCase() || 'U'}</span>
              </div>
            )}
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full border-2 border-white dark:border-gray-900"></div>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-bold text-gray-800 dark:text-white">{profile.name}</p>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{profile.title}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;