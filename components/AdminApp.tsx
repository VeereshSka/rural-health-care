import React, { useState, useEffect, useCallback } from 'react';
import { 
  CircleGauge, UsersRound, Stethoscope, ClipboardSignature, Pill, CalendarCheck2, LogOut,
  ChevronLeft, ChevronRight, Search, Users, Mail, Phone, MapPin, Calendar, RefreshCw,
  Download, Shield, Activity, Bell, Eye, Clock, FileText, UserCheck, TrendingUp
} from 'lucide-react';
import type { Page, Doctor, Profile, CitizenAccount, Appointment } from '../types';
import Dashboard from './Dashboard';
import Patients from './Patients';
import Doctors from './Doctors';
import Appointments from './Appointments';
import Pharmacy from './Pharmacy';
import Settings from './Settings';
import AdminDoctorManager from './AdminDoctorManager';
import { getCitizenAccounts, subscribeToCitizenAccounts, getActiveCitizenAccount } from '../lib/citizenAccounts';
import { authApi, appointmentsApi } from '../services/api';

type AdminPage = 'Dashboard' | 'Users' | 'Patients' | 'Doctors' | 'Appointments' | 'Pharmacy' | 'Settings';

const adminPages: { id: AdminPage; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  { id: 'Dashboard', label: 'Dashboard', icon: CircleGauge, description: 'Overview & Analytics' },
  { id: 'Users', label: 'Registered Users', icon: Users, description: 'Users & Activity' },
  { id: 'Patients', label: 'Patients', icon: UsersRound, description: 'Patient Records' },
  { id: 'Doctors', label: 'Doctors', icon: Stethoscope, description: 'Doctor Management' },
  { id: 'Appointments', label: 'Appointments', icon: CalendarCheck2, description: 'Schedules' },
  { id: 'Pharmacy', label: 'Pharmacy', icon: Pill, description: 'Inventory' },
  { id: 'Settings', label: 'Settings', icon: ClipboardSignature, description: 'System Config' },
];

interface UserWithActivity extends CitizenAccount {
  appointmentsCount?: number;
  lastActivity?: string;
  status?: 'Active' | 'Inactive';
  appointments?: Appointment[];
}

// User Management Component
const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserWithActivity[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithActivity[]>([]);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserWithActivity | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'recent' | 'active'>('all');

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load all appointments for activity tracking
      let appointments: Appointment[] = [];
      try {
        appointments = await appointmentsApi.getAll();
        setAllAppointments(appointments);
      } catch {
        console.warn('Could not load appointments');
      }

      // Get local accounts (these are always available)
      const localAccounts = getCitizenAccounts();
      
      // Also check for active citizen account that might not be in the list
      const activeCitizen = getActiveCitizenAccount();
      
      // Combine local accounts with active citizen if not already present
      const allLocalAccounts = [...localAccounts];
      if (activeCitizen) {
        const exists = allLocalAccounts.some(
          (acc) => acc.email?.toLowerCase() === activeCitizen.email?.toLowerCase()
        );
        if (!exists) {
          allLocalAccounts.push(activeCitizen);
        }
      }
      
      // Try to load users from backend
      let backendUsers: any[] = [];
      let backendError = false;
      try {
        backendUsers = await authApi.getUsers();
      } catch (err) {
        console.warn('Backend users fetch failed', err);
        backendError = true;
      }

      // Merge backend and local users (remove duplicates by email)
      const emailSet = new Set<string>();
      const allUsers: UserWithActivity[] = [];

      // First add backend users
      backendUsers
        .filter((user) => user.role === 'citizen')
        .forEach((user) => {
          const email = user.email?.toLowerCase();
          if (email && !emailSet.has(email)) {
            emailSet.add(email);
            
            // Find appointments for this user
            const userAppointments = appointments.filter(
              (apt) => apt.patientName?.toLowerCase().includes(user.name?.toLowerCase()) ||
                       apt.patientName?.toLowerCase() === user.name?.toLowerCase()
            );
            
            const lastAppointment = userAppointments.sort((a, b) => 
              new Date(b.date).getTime() - new Date(a.date).getTime()
            )[0];

            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const isActive = lastAppointment 
              ? new Date(lastAppointment.date) > thirtyDaysAgo 
              : new Date(user.createdAt) > thirtyDaysAgo;

            allUsers.push({
              id: String(user.id),
              name: user.name,
              email: user.email,
              phone: user.phone,
              createdAt: user.createdAt || new Date().toISOString(),
              village: user.village,
              district: user.district,
              appointmentsCount: userAppointments.length,
              lastActivity: lastAppointment?.date || user.createdAt,
              status: (isActive ? 'Active' : 'Inactive') as 'Active' | 'Inactive',
              appointments: userAppointments,
            });
          }
        });

      // Then add local accounts that weren't in backend
      allLocalAccounts.forEach((localUser) => {
        const email = localUser.email?.toLowerCase();
        if (email && !emailSet.has(email)) {
          emailSet.add(email);
          
          const userAppointments = appointments.filter(
            (apt) => apt.patientName?.toLowerCase().includes(localUser.name?.toLowerCase()) ||
                     apt.patientName?.toLowerCase() === localUser.name?.toLowerCase()
          );
          
          const lastAppointment = userAppointments.sort((a, b) => 
            new Date(b.date).getTime() - new Date(a.date).getTime()
          )[0];

          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          const isActive = lastAppointment 
            ? new Date(lastAppointment.date) > thirtyDaysAgo 
            : new Date(localUser.createdAt) > thirtyDaysAgo;

          allUsers.push({
            ...localUser,
            appointmentsCount: userAppointments.length,
            lastActivity: lastAppointment?.date || localUser.createdAt,
            status: (isActive ? 'Active' : 'Inactive') as 'Active' | 'Inactive',
            appointments: userAppointments,
          });
        }
      });

      // Sort by creation date
      allUsers.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setUsers(allUsers);
      setFilteredUsers(allUsers);
      setError(backendError && allUsers.length > 0 ? 'Showing local data (backend unavailable)' : null);
    } catch (err) {
      console.warn('Falling back to local accounts only', err);
      const localAccounts = getCitizenAccounts();
      const activeCitizen = getActiveCitizenAccount();
      const allLocalAccounts = [...localAccounts];
      if (activeCitizen && !allLocalAccounts.some(a => a.email?.toLowerCase() === activeCitizen.email?.toLowerCase())) {
        allLocalAccounts.push(activeCitizen);
      }
      const localUsers = allLocalAccounts.map(u => ({
        ...u,
        appointmentsCount: 0,
        status: 'Active' as const,
        lastActivity: u.createdAt,
        appointments: [],
      }));
      setUsers(localUsers);
      setFilteredUsers(localUsers);
      setError(localUsers.length > 0 ? 'Showing local data' : 'No registered users found');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
    const unsubscribe = subscribeToCitizenAccounts(() => loadUsers());
    return unsubscribe;
  }, [loadUsers]);

  useEffect(() => {
    let result = users;
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(user => 
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone?.toLowerCase().includes(query) ||
        user.village?.toLowerCase().includes(query) ||
        user.district?.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (filterStatus === 'recent') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      result = result.filter(user => new Date(user.createdAt) > weekAgo);
    } else if (filterStatus === 'active') {
      result = result.filter(user => user.status === 'Active');
    }

    setFilteredUsers(result);
  }, [searchQuery, users, filterStatus]);

  const handleExport = useCallback(() => {
    if (users.length === 0) return;
    const header = 'Name,Email,Phone,Village,District,Joined,Appointments,Status\n';
    const rows = users
      .map((u) => [u.name, u.email, u.phone ?? '', u.village ?? '', u.district ?? '', u.createdAt, u.appointmentsCount ?? 0, u.status ?? 'Unknown']
        .map((v) => `"${String(v)?.replace?.(/"/g, '""') ?? ''}"`).join(','))
      .join('\n');
    const csv = `${header}${rows}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `registered-users-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [users]);

  const formatDate = (isoDate: string) => {
    try {
      return new Date(isoDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return isoDate;
    }
  };

  const formatDateTime = (isoDate: string) => {
    try {
      return new Date(isoDate).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoDate;
    }
  };

  const activeUsersCount = users.filter(u => u.status === 'Active').length;
  const totalAppointments = users.reduce((sum, u) => sum + (u.appointmentsCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Registered Users & Activity</h2>
          <p className="text-white/60 mt-1">View all registered users and their platform activity</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadUsers}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleExport}
            disabled={users.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30 transition-all disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-sky-500/20 to-blue-500/20 border border-sky-500/30 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sky-300 text-sm">Total Registered</p>
              <p className="text-3xl font-bold text-white mt-1">{users.length}</p>
            </div>
            <div className="p-3 bg-sky-500/20 rounded-xl">
              <Users className="h-6 w-6 text-sky-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/30 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-300 text-sm">Active Users</p>
              <p className="text-3xl font-bold text-white mt-1">{activeUsersCount}</p>
            </div>
            <div className="p-3 bg-emerald-500/20 rounded-xl">
              <UserCheck className="h-6 w-6 text-emerald-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-500/20 to-violet-500/20 border border-purple-500/30 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-300 text-sm">Total Appointments</p>
              <p className="text-3xl font-bold text-white mt-1">{totalAppointments}</p>
            </div>
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <CalendarCheck2 className="h-6 w-6 text-purple-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-300 text-sm">This Week</p>
              <p className="text-3xl font-bold text-white mt-1">
                {users.filter(u => {
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return new Date(u.createdAt) > weekAgo;
                }).length}
              </p>
            </div>
            <div className="p-3 bg-amber-500/20 rounded-xl">
              <TrendingUp className="h-6 w-6 text-amber-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/40" />
          <input
            type="text"
            placeholder="Search by name, email, phone, village, or district..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filterStatus === 'all' 
                ? 'bg-sky-500 text-white' 
                : 'bg-white/5 text-white/70 hover:bg-white/10'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filterStatus === 'active' 
                ? 'bg-emerald-500 text-white' 
                : 'bg-white/5 text-white/70 hover:bg-white/10'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setFilterStatus('recent')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filterStatus === 'recent' 
                ? 'bg-purple-500 text-white' 
                : 'bg-white/5 text-white/70 hover:bg-white/10'
            }`}
          >
            New This Week
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 text-amber-300 text-sm">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="text-left px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">User</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">Contact</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">Activity</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">Status</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">Registered</th>
                <th className="text-right px-6 py-4 text-xs font-semibold text-white/60 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-white/50">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
                    Loading registered users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-white/50">
                    {searchQuery ? 'No users match your search' : 'No users registered yet'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr 
                    key={user.id} 
                    className="hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => setSelectedUser(selectedUser?.id === user.id ? null : user)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white">{user.name}</p>
                          <p className="text-xs text-white/50">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {user.phone ? (
                          <div className="flex items-center gap-2 text-sm text-white/80">
                            <Phone className="h-4 w-4 text-white/40" />
                            {user.phone}
                          </div>
                        ) : (
                          <span className="text-white/40 text-sm">No phone</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CalendarCheck2 className="h-4 w-4 text-purple-400" />
                          <span className="text-sm text-white">{user.appointmentsCount || 0} appointments</span>
                        </div>
                        {user.lastActivity && (
                          <div className="flex items-center gap-2 text-xs text-white/50">
                            <Clock className="h-3 w-3" />
                            Last: {formatDate(user.lastActivity)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        user.status === 'Active' 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Active' ? 'bg-emerald-400' : 'bg-gray-400'}`}></span>
                        {user.status || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-white/70">{formatDate(user.createdAt)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        className="p-2 rounded-lg bg-white/5 hover:bg-sky-500/20 text-white/60 hover:text-sky-400 transition-all"
                        onClick={(e) => { e.stopPropagation(); setSelectedUser(user); }}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Detail Modal with Activity */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedUser(null)}>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-sky-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
                  {selectedUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedUser.name}</h3>
                  <p className="text-white/60">{selectedUser.email}</p>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    selectedUser.status === 'Active' 
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedUser.status === 'Active' ? 'bg-emerald-400' : 'bg-gray-400'}`}></span>
                    {selectedUser.status}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 rounded-lg hover:bg-white/10 text-white/60">
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-white/50 uppercase tracking-wider mb-2">Contact Information</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-white">
                    <Mail className="h-5 w-5 text-sky-400" />
                    {selectedUser.email}
                  </div>
                  {selectedUser.phone && (
                    <div className="flex items-center gap-3 text-white">
                      <Phone className="h-5 w-5 text-emerald-400" />
                      {selectedUser.phone}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-white/50 uppercase tracking-wider mb-2">Account Details</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-white">
                    <Calendar className="h-5 w-5 text-purple-400" />
                    Registered: {formatDate(selectedUser.createdAt)}
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <Clock className="h-5 w-5 text-amber-400" />
                    Last Activity: {formatDate(selectedUser.lastActivity || selectedUser.createdAt)}
                  </div>
                </div>
              </div>
            </div>

            {/* User Activity Section */}
            <div className="bg-white/5 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs text-white/50 uppercase tracking-wider">User Activity</p>
                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full">
                  {selectedUser.appointmentsCount || 0} Appointments
                </span>
              </div>
              
              {selectedUser.appointments && selectedUser.appointments.length > 0 ? (
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {selectedUser.appointments.map((apt, idx) => (
                    <div key={apt.id || idx} className="bg-white/5 rounded-lg p-3 border border-white/5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-white">{apt.doctorName}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          apt.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' :
                          apt.status === 'Scheduled' ? 'bg-sky-500/20 text-sky-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {apt.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-white/60">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(apt.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {apt.time}
                        </span>
                      </div>
                      {apt.reason && (
                        <p className="text-xs text-white/40 mt-2">{apt.reason}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-white/40">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No appointments recorded yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface AdminAppProps {
  onLogout: () => void;
}

const ADMIN_PROFILE_STORAGE_KEY = 'ruralcare-admin-profile';

const defaultAdminProfile: Profile = {
  name: 'Command Admin',
  title: 'Chief Operations',
  email: 'admin@ruralcare.org',
  phone: '+91 98765 43210',
  avatarUrl: '',
};

const loadAdminProfile = (): Profile => {
  if (typeof window === 'undefined') return defaultAdminProfile;
  try {
    const stored = localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...defaultAdminProfile, ...parsed };
    }
  } catch {
    // ignore
  }
  return defaultAdminProfile;
};

const saveAdminProfile = (profile: Profile) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
};

const AdminApp: React.FC<AdminAppProps> = ({ onLogout }) => {
  const [currentPage, setCurrentPage] = useState<AdminPage>('Dashboard');
  const [doctorToBook, setDoctorToBook] = useState<Doctor | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [adminProfile, setAdminProfile] = useState<Profile>(loadAdminProfile);

  // Persist admin profile changes to localStorage
  useEffect(() => {
    saveAdminProfile(adminProfile);
  }, [adminProfile]);

  const renderPage = () => {
    switch (currentPage) {
      case 'Users':
        return <UserManagement />;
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
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* Enhanced Sidebar */}
      <aside 
        className={`fixed lg:sticky top-0 left-0 h-screen bg-slate-900/95 backdrop-blur-xl border-r border-white/10 transition-all duration-300 z-40 flex flex-col ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        {/* Logo Section */}
        <div className="flex items-center justify-center h-20 border-b border-white/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-purple-500/10 to-pink-500/10"></div>
          {!sidebarCollapsed ? (
            <div className="relative flex flex-col items-center">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-sky-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                RuralCare
              </h1>
              <span className="text-[10px] font-medium text-white/50 tracking-widest uppercase mt-1">
                Admin Portal
              </span>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Shield className="h-5 w-5 text-white" />
            </div>
          )}
        </div>

        {/* Admin Profile */}
        {!sidebarCollapsed && (
          <div className="px-4 py-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              {adminProfile.avatarUrl ? (
                <img 
                  src={adminProfile.avatarUrl} 
                  alt={adminProfile.name}
                  className="w-10 h-10 rounded-full ring-2 ring-sky-500/50 object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full ring-2 ring-sky-500/50 bg-gradient-to-br from-sky-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                  {adminProfile.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{adminProfile.name}</p>
                <p className="text-xs text-white/50 truncate">{adminProfile.title}</p>
              </div>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {!sidebarCollapsed && (
            <p className="px-3 text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3">
              Main Menu
            </p>
          )}
          <div className="space-y-1">
            {adminPages.map((page) => {
              const Icon = page.icon;
              const isActive = currentPage === page.id;
              return (
                <button
                  key={page.id}
                  onClick={() => setCurrentPage(page.id)}
                  title={sidebarCollapsed ? page.label : ''}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300 group ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-sky-500/25'
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? '' : 'group-hover:scale-110'} transition-transform`} />
                  {!sidebarCollapsed && (
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium">{page.label}</p>
                      <p className={`text-xs ${isActive ? 'text-white/80' : 'text-white/40'}`}>{page.description}</p>
                    </div>
                  )}
                  {isActive && !sidebarCollapsed && (
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Quick Stats */}
        {!sidebarCollapsed && (
          <div className="px-4 py-4 border-t border-white/10">
            <div className="bg-gradient-to-br from-sky-500/10 to-purple-500/10 border border-white/10 rounded-xl p-3">
              <div className="flex items-center gap-2 text-xs text-white/60 mb-2">
                <Activity className="h-4 w-4" />
                System Status
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                <span className="text-sm text-emerald-400 font-medium">All Systems Online</span>
              </div>
            </div>
          </div>
        )}

        {/* Collapse Button */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="flex items-center justify-center py-4 border-t border-white/10 hover:bg-white/5 transition-all"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500/20 to-purple-500/20 flex items-center justify-center hover:scale-110 transition-transform">
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4 text-white/60" />
            ) : (
              <ChevronLeft className="h-4 w-4 text-white/60" />
            )}
          </div>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-xl border-b border-white/10">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-xl font-bold text-white">
                  {adminPages.find(p => p.id === currentPage)?.label || 'Dashboard'}
                </h1>
                <p className="text-sm text-white/50">
                  {adminPages.find(p => p.id === currentPage)?.description}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Search Bar */}
              <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
                <Search className="h-4 w-4 text-white/40" />
                <input
                  type="text"
                  placeholder="Quick search..."
                  className="bg-transparent border-none outline-none text-white placeholder-white/40 text-sm w-40"
                />
              </div>
              
              {/* Notifications */}
              <button className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all">
                <Bell className="h-5 w-5 text-white/60" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              
              {/* Logout Button */}
              <button 
                onClick={onLogout} 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-purple-500 font-semibold shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {renderPage()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminApp;
