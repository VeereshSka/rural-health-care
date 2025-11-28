import React, { useState } from 'react';
import { CircleGauge, UsersRound, Stethoscope, ClipboardSignature, Pill, CalendarCheck2, LogOut } from 'lucide-react';
import type { Page, Doctor, Profile } from '../types';
import Dashboard from './Dashboard';
import Patients from './Patients';
import Doctors from './Doctors';
import Appointments from './Appointments';
import Pharmacy from './Pharmacy';
import Settings from './Settings';
import AdminDoctorManager from './AdminDoctorManager';

const adminPages: { id: Page; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  { id: 'Dashboard', label: 'Mission Feed', icon: CircleGauge, description: 'Command telemetry & KPIs' },
  { id: 'Patients', label: 'Patients', icon: UsersRound, description: 'Admissions & vitals oversight' },
  { id: 'Doctors', label: 'Doctors', icon: Stethoscope, description: 'Roster, dispatch, availability' },
  { id: 'Appointments', label: 'Appointments', icon: CalendarCheck2, description: 'Tele-consults & schedules' },
  { id: 'Pharmacy', label: 'Pharmacy', icon: Pill, description: 'Inventory & cold-chain' },
  { id: 'Settings', label: 'System Settings', icon: ClipboardSignature, description: 'Org profile & policy' },
];

interface AdminAppProps {
  onLogout: () => void;
}

const AdminApp: React.FC<AdminAppProps> = ({ onLogout }) => {
  const [currentPage, setCurrentPage] = useState<typeof adminPages[number]['id']>('Dashboard');
  const [doctorToBook, setDoctorToBook] = useState<Doctor | null>(null);
  const [adminProfile, setAdminProfile] = useState<Profile>({
    name: 'Command Admin',
    title: 'Chief Operations',
    email: 'admin@ruralcare.org',
    phone: '+91 98765 43210',
    avatarUrl: 'https://randomuser.me/api/portraits/men/20.jpg',
  });

  const renderPage = () => {
    switch (currentPage) {
      case 'Patients':
        return <Patients />;
      case 'Doctors':
        return (
          <div className="space-y-10">
            <AdminDoctorManager />
            <Doctors
              onBookAppointment={(doctor) => {
                setDoctorToBook(doctor);
                setCurrentPage('Appointments');
              }}
              userLocation={null}
            />
          </div>
        );
      case 'Appointments':
        return <Appointments doctorToBook={doctorToBook} viewMode="admin" />;
      case 'Pharmacy':
        return <Pharmacy userLocation={null} userCoords={null} />;
      case 'Settings':
        return <Settings profile={adminProfile} setProfile={setAdminProfile} />;
      default:
        return <Dashboard showPredictor={false} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-6">
          <div>
            <p className="text-xs tracking-[0.4em] uppercase text-sky-400">RuralCare Ops</p>
            <h1 className="text-2xl font-bold">Admin Command</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <p className="text-sm text-white/70">Secured access</p>
            <button onClick={onLogout} className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-sky-500 to-purple-500 font-semibold shadow-lg shadow-purple-500/25">
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col gap-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {adminPages.map((page) => {
            const Icon = page.icon;
            const isActive = currentPage === page.id;
            return (
              <button
                key={page.id}
                onClick={() => setCurrentPage(page.id)}
                className={`text-left rounded-3xl border p-5 transition-all duration-300 ${
                  isActive
                    ? 'border-sky-500 bg-gradient-to-br from-sky-500/20 to-purple-500/20 shadow-lg shadow-sky-500/20'
                    : 'border-white/10 bg-white/5 hover:border-sky-500/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`p-3 rounded-2xl ${isActive ? 'bg-white/10' : 'bg-white/5'}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm uppercase tracking-[0.4em] text-white/60">{page.label}</p>
                    <p className="text-lg font-semibold">{page.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-2xl p-8 shadow-2xl">
          {renderPage()}
        </div>
      </div>
    </div>
  );
};

export default AdminApp;
