
import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import Dashboard from './Dashboard';
import Patients from './Patients';
import Doctors from './Doctors';
import Appointments from './Appointments';
import Pharmacy from './Pharmacy';
import Settings from './Settings';
import MyLocation from './MyLocation';
import type { Page, Doctor, Profile } from '../types';
import { getCityFromCoordinates } from '../services/geminiService';

const MainApp: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState<Page>('Dashboard');
  const [doctorToBook, setDoctorToBook] = useState<Doctor | null>(null);
  const [profile, setProfile] = useState<Profile>({
    name: 'Asha Sharma',
    title: 'Community Health Officer',
    email: 'asha.sharma@ruralcare.org',
    phone: '+91 (987) 654-3210',
    avatarUrl: 'https://randomuser.me/api/portraits/women/60.jpg',
  });
  const [userLocation, setUserLocation] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  );

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);
  
  const fetchAndSetUserLocation = async () => {
    setUserLocation("Fetching...");
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const city = await getCityFromCoordinates({ latitude, longitude });
                    setUserLocation(city);
                } catch (error) {
                    console.error("Failed to fetch user city:", error);
                    setUserLocation("Unknown");
                }
            },
            (error) => {
                console.error("Error getting user location:", error);
                setUserLocation("Permission Denied");
            },
            { timeout: 10000 }
        );
    } else {
        setUserLocation("Not Supported");
    }
  };

  useEffect(() => {
    fetchAndSetUserLocation();
  }, []);

  const handleManualLocationUpdate = (city: string) => {
    if (city && city.trim()) {
      setUserLocation(city.trim());
    }
  };

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleBookAppointment = (doctor: Doctor) => {
    setDoctorToBook(doctor);
    setCurrentPage('Appointments');
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'Dashboard':
        return <Dashboard />;
      case 'Patients':
        return <Patients />;
      case 'Doctors':
        return <Doctors onBookAppointment={handleBookAppointment} userLocation={userLocation} />;
      case 'Appointments':
        return <Appointments doctorToBook={doctorToBook} />;
      case 'Pharmacy':
        return <Pharmacy userLocation={userLocation} />;
      case 'My Location':
        return <MyLocation />;
      case 'Settings':
        return <Settings profile={profile} setProfile={setProfile} />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans">
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage}
        isCollapsed={isSidebarCollapsed}
        setCollapsed={setIsSidebarCollapsed}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title={currentPage} 
          profile={profile} 
          theme={theme} 
          toggleTheme={toggleTheme} 
          userLocation={userLocation}
          onUpdateLocation={fetchAndSetUserLocation}
          onSetLocationManually={handleManualLocationUpdate}
        />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-6 lg:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default MainApp;