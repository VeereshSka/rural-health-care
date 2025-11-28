import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import CitizenHome from './CitizenHome';
import Doctors from './Doctors';
import Appointments from './Appointments';
import Pharmacy from './Pharmacy';
import MyLocation from './MyLocation';
import Settings from './Settings';
import type { CitizenAccount, Doctor, Page, Profile } from '../types';
import { getActiveCitizenAccount, subscribeToActiveCitizen } from '../lib/citizenAccounts';
import { clearManualLocation, getManualLocation, saveManualLocation, subscribeToLocationChanges } from '../lib/locationSync';
import { locationApi } from '../services/api';

interface CitizenAppProps {
  onLogout: () => void;
}

type Coordinates = { latitude: number; longitude: number };

const citizenNavItems: Page[] = ['Dashboard', 'Doctors', 'Appointments', 'Pharmacy', 'My Location'];
const PROFILE_STORAGE_KEY = 'userProfile';

const defaultProfile: Profile = {
  name: 'Village Member',
  title: 'Citizen User',
  email: 'member@ruralcare.org',
  phone: '+91 90000 00000',
  avatarUrl: ''
};

const CitizenApp: React.FC<CitizenAppProps> = ({ onLogout }) => {
  const [currentPage, setCurrentPage] = useState<Page>('Dashboard');
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [doctorToBook, setDoctorToBook] = useState<Doctor | null>(null);
  const [activeCitizen, setActiveCitizen] = useState<CitizenAccount | null>(() => getActiveCitizenAccount());
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'locating' | 'error'>('idle');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile>(() => {
    if (typeof window === 'undefined') return defaultProfile;
    try {
      const cached = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (cached) {
        return JSON.parse(cached) as Profile;
      }
    } catch {
      /* ignore */
    }
    const active = getActiveCitizenAccount();
    if (active) {
      return {
        ...defaultProfile,
        name: active.name || defaultProfile.name,
        email: active.email,
        phone: active.phone ?? defaultProfile.phone,
      };
    }
    return defaultProfile;
  });
  const manualOverrideRef = useRef(false);
  const manualEventSourceRef = useRef<'self-clear' | null>(null);
  const initialLocationRequested = useRef(false);
  const activeOwnerId = useMemo(() => activeCitizen?.email?.toLowerCase() || activeCitizen?.id || null, [activeCitizen]);

  const sectionTitle = useMemo(() => {
    switch (currentPage) {
      case 'Doctors':
        return 'Doctors & Specialists';
      case 'Appointments':
        return 'Appointments';
      case 'Pharmacy':
        return 'Nearby Pharmacy Support';
      case 'My Location':
        return 'My Location & Coverage';
      case 'Settings':
        return 'Account Settings';
      default:
        return 'Village Command Center';
    }
  }, [currentPage]);

  const handleUpdateLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationStatus('error');
      setLocationError('Your browser does not support GPS. Please set the location manually.');
      return;
    }
    setLocationStatus('locating');
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setUserCoords(coords);
        manualOverrideRef.current = false;
        manualEventSourceRef.current = 'self-clear';
        clearManualLocation();
        try {
          const detectedCity = await locationApi.getCityFromCoords(coords.latitude, coords.longitude);
          setUserLocation(detectedCity);
        } catch {
          setUserLocation(`GPS Fix (${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)})`);
        } finally {
          setLocationStatus('idle');
        }
      },
      () => {
        setLocationStatus('error');
        setLocationError('Unable to fetch GPS location. Please set it manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToActiveCitizen((record) => setActiveCitizen(record));
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!activeCitizen) return;
    setProfile((prev) => {
      const next: Profile = {
        ...prev,
        name: activeCitizen.name || prev.name,
        email: activeCitizen.email,
        phone: activeCitizen.phone ?? prev.phone,
      };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [activeCitizen]);

  // Persist profile changes to localStorage whenever profile is updated via setProfile
  const handleSetProfile: React.Dispatch<React.SetStateAction<Profile>> = useCallback((action) => {
    setProfile((prev) => {
      const next = typeof action === 'function' ? action(prev) : action;
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const hydrateManualLocation = useCallback(() => {
    const saved = getManualLocation(activeOwnerId || undefined);
    if (!saved) {
      manualOverrideRef.current = false;
      if (activeCitizen) {
        const fallbackLabel = [activeCitizen.village, activeCitizen.district].filter(Boolean).join(', ').trim();
        if (fallbackLabel) {
          setUserLocation(fallbackLabel);
        } else {
          setUserLocation(null);
        }
        if (activeCitizen.latitude && activeCitizen.longitude) {
          setUserCoords({ latitude: activeCitizen.latitude, longitude: activeCitizen.longitude });
        } else {
          setUserCoords(null);
        }
      }
      return false;
    }
    manualOverrideRef.current = true;
    const prettyName = saved.name?.split(',').slice(0, 2).join(', ').trim() || saved.name;
    setUserLocation(prettyName);
    if (saved.latitude && saved.longitude) {
      setUserCoords({ latitude: saved.latitude, longitude: saved.longitude });
    } else {
      setUserCoords(null);
    }
    setLocationStatus('idle');
    setLocationError(null);
    return true;
  }, [activeCitizen, activeOwnerId]);

  useEffect(() => {
    hydrateManualLocation();
    const unsubscribe = subscribeToLocationChanges(() => {
      const applied = hydrateManualLocation();
      if (!applied) {
        if (manualEventSourceRef.current === 'self-clear') {
          manualEventSourceRef.current = null;
          return;
        }
        setUserCoords(null);
        setUserLocation(null);
        setLocationStatus('idle');
        setLocationError(null);
        if (!initialLocationRequested.current) {
          initialLocationRequested.current = true;
          handleUpdateLocation();
        }
      }
    });
    return unsubscribe;
  }, [hydrateManualLocation, handleUpdateLocation]);

  useEffect(() => {
    if (manualOverrideRef.current || initialLocationRequested.current) return;
    initialLocationRequested.current = true;
    handleUpdateLocation();
  }, [handleUpdateLocation]);

  const handleSetLocationManually = useCallback(async (city: string) => {
    const label = city.trim();
    if (!label) return;
    setLocationStatus('locating');
    setLocationError(null);
    try {
      const coords = await locationApi.getCoordsFromName(label);
      if (coords) {
        saveManualLocation({ latitude: coords.latitude, longitude: coords.longitude, name: label, isManual: true, ownerId: activeOwnerId || undefined });
        setUserCoords(coords);
      } else {
        saveManualLocation({ latitude: 0, longitude: 0, name: label, isManual: true, ownerId: activeOwnerId || undefined });
        setUserCoords(null);
      }
      manualOverrideRef.current = true;
      setUserLocation(label);
      setLocationStatus('idle');
    } catch {
      setLocationStatus('error');
      setLocationError('Unable to resolve that location. Please try a nearby town or city.');
    }
  }, [activeOwnerId]);

  const renderPage = () => {
    switch (currentPage) {
      case 'Doctors':
        return (
          <Doctors
            userLocation={userLocation}
            onBookAppointment={(doctor) => {
              setDoctorToBook(doctor);
              setCurrentPage('Appointments');
            }}
          />
        );
      case 'Appointments':
        return <Appointments doctorToBook={doctorToBook} viewMode="citizen" />;
      case 'Pharmacy':
        return <Pharmacy userLocation={userLocation} userCoords={userCoords} />;
      case 'My Location':
        return <MyLocation />;
      case 'Settings':
        return <Settings profile={profile} setProfile={handleSetProfile} />;
      default:
        return (
          <CitizenHome
            onLogout={onLogout}
            profile={profile}
            citizenAccount={activeCitizen}
            userLocation={userLocation}
            userCoords={userCoords}
            requestLocationRefresh={handleUpdateLocation}
            locationStatus={locationStatus}
            locationError={locationError}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-100 dark:bg-gray-950 text-gray-900 dark:text-white">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isCollapsed={isSidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        navItems={citizenNavItems}
      />
      <div className="flex-1 flex flex-col">
        <Header
          title={sectionTitle}
          profile={profile}
          userLocation={userLocation}
          onUpdateLocation={handleUpdateLocation}
          onSetLocationManually={handleSetLocationManually}
          onLogout={onLogout}
        />
        {(locationStatus === 'locating' || locationError) && (
          <div className="px-6 py-3 bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-100 border-b border-amber-200 dark:border-amber-800 text-sm">
            {locationStatus === 'locating' ? 'Fetching your current GPS fix…' : locationError}
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50 dark:bg-gray-950">
          <div className="max-w-6xl mx-auto space-y-8">
            {renderPage()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default CitizenApp;
