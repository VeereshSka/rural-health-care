
import React, { useEffect, useState, useCallback } from 'react';
import PrognosisPredictor from './PrognosisPredictor';
import ClinicLocator from './HospitalLocator';
import HospitalBooking from './HospitalBooking';
import AdmissionsChart from './AdmissionsChart';
import OperationalPulse from './OperationalPulse';
import CitizenAccountsPanel from './CitizenAccountsPanel';
import type { AdmissionDataPoint } from '../types';
import { dashboardApi } from '../services/api';

interface DashboardProps {
  showPredictor?: boolean;
}

interface DashboardStats {
  registered_patients: number;
  available_workers: number;
  consultations: number;
  home_visits: number;
}

const gradientClasses = [
  'from-sky-500 via-cyan-500 to-blue-500',
  'from-purple-500 via-violet-500 to-indigo-500',
  'from-pink-500 via-rose-500 to-red-500',
  'from-emerald-500 via-green-500 to-teal-500',
];

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactElement; isLoading?: boolean; index: number }> = ({ title, value, icon, isLoading, index }) => (
  <div className="group relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 hover:shadow-2xl hover:shadow-sky-500/10 hover:-translate-y-2 transition-all duration-500 overflow-hidden">
    {/* Gradient Overlay */}
    <div className={`absolute inset-0 bg-gradient-to-br ${gradientClasses[index]} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}></div>
    
    {/* Animated Border Effect */}
    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${gradientClasses[index]} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} style={{padding: '1px', mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)', maskComposite: 'xor', WebkitMaskComposite: 'xor'}}></div>
    
    <div className="relative flex items-center justify-between">
        <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{title}</p>
            {isLoading ? (
              <div className="h-9 w-20 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-gray-700 dark:via-gray-600 dark:to-gray-700 rounded-lg animate-shimmer bg-[length:200%_100%]"></div>
            ) : (
              <p className={`text-4xl font-bold font-display bg-gradient-to-r ${gradientClasses[index]} bg-clip-text text-transparent`}>{value}</p>
            )}
        </div>
        <div className={`relative p-4 rounded-2xl bg-gradient-to-br ${gradientClasses[index]} shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300`}>
            <div className="text-white">{icon}</div>
            <div className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>
    </div>
    
    {/* Sparkle Effect */}
    <div className="absolute top-4 right-20 w-1 h-1 bg-white rounded-full opacity-0 group-hover:opacity-100 animate-ping"></div>
  </div>
);

const BackendStatusIndicator: React.FC<{ isConnected: boolean }> = ({ isConnected }) => (
    <div className={`hidden md:flex items-center space-x-3 px-4 py-2 rounded-xl backdrop-blur-xl border transition-all duration-300 ${
      isConnected 
        ? 'bg-emerald-500/10 border-emerald-500/30 shadow-lg shadow-emerald-500/10' 
        : 'bg-red-500/10 border-red-500/30 shadow-lg shadow-red-500/10'
    }`}>
        <div className="relative flex h-3 w-3">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isConnected ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
          <span className={`relative inline-flex rounded-full h-3 w-3 ${isConnected ? 'bg-gradient-to-br from-emerald-400 to-green-500' : 'bg-gradient-to-br from-red-400 to-rose-500'}`}></span>
        </div>
        <span className={`text-xs font-mono font-bold tracking-wide ${isConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {isConnected ? '● ONLINE' : '○ OFFLINE'}
        </span>
    </div>
);

const Dashboard: React.FC<DashboardProps> = ({ showPredictor = true }) => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [chartData, setChartData] = useState<AdmissionDataPoint[]>([]);
    const [isLoadingStats, setIsLoadingStats] = useState(true);
    const [isLoadingChart, setIsLoadingChart] = useState(true);
    const [isBackendConnected, setIsBackendConnected] = useState(true);
    const [period, setPeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
    const [viewMode, setViewMode] = useState<'Chart' | 'Table'>('Chart');

    // Fetch dashboard stats from database
    const fetchStats = useCallback(async () => {
        setIsLoadingStats(true);
        try {
            const data = await dashboardApi.getStats();
            setStats(data);
            setIsBackendConnected(true);
        } catch (error) {
            console.error("Failed to fetch dashboard stats:", error);
            setIsBackendConnected(false);
            // Fallback to zeros
            setStats({
                registered_patients: 0,
                available_workers: 0,
                consultations: 0,
                home_visits: 0
            });
        } finally {
            setIsLoadingStats(false);
        }
    }, []);

    // Fetch chart data
    const fetchChartData = useCallback(async () => {
        setIsLoadingChart(true);
        try {
            const data = await dashboardApi.getAdmissionTrends(period);
            if (data && data.length > 0) {
                setChartData(data);
            } else {
                // Generate sample data if no API data
                const days = period === 'Monthly' 
                    ? Array.from({ length: 30 }, (_, i) => `D${i + 1}`)
                    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                setChartData(days.map(day => ({
                    day,
                    count: Math.floor(Math.random() * 30) + 10
                })));
            }
        } catch (error) {
            console.error("Failed to fetch chart data:", error);
            // Fallback sample data
            const days = period === 'Monthly' 
                ? Array.from({ length: 30 }, (_, i) => `D${i + 1}`)
                : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            setChartData(days.map(day => ({
                day,
                count: Math.floor(Math.random() * 30) + 10
            })));
        } finally {
            setIsLoadingChart(false);
        }
    }, [period]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    useEffect(() => {
        fetchChartData();
    }, [fetchChartData]);

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display bg-gradient-to-r from-gray-800 via-gray-700 to-gray-600 dark:from-white dark:via-gray-100 dark:to-gray-300 bg-clip-text text-transparent">Dashboard Overview</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Welcome back! Here's what's happening today.</p>
        </div>
        <BackendStatusIndicator isConnected={isBackendConnected} />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Registered Patients" 
          value={stats?.registered_patients?.toString() || '0'} 
          isLoading={isLoadingStats}
          index={0}
          icon={<svg className="h-7 w-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>} 
        />
        <StatCard 
          title="Available Workers" 
          value={stats?.available_workers?.toString() || '0'} 
          isLoading={isLoadingStats}
          index={1}
          icon={<svg className="h-7 w-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21v-2a6 6 0 00-12 0v2" /></svg>} 
        />
        <StatCard 
          title="Consultations" 
          value={stats?.consultations?.toString() || '0'} 
          isLoading={isLoadingStats}
          index={2}
          icon={<svg className="h-7 w-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>} 
        />
        <StatCard 
          title="Home Visits" 
          value={stats?.home_visits?.toString() || '0'} 
          isLoading={isLoadingStats}
          index={3}
          icon={<svg className="h-7 w-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>} 
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           {showPredictor && (
             <>
               <ClinicLocator />
               <HospitalBooking />
             </>
           )}
           {!showPredictor && <CitizenAccountsPanel />}
        </div>
        <div className="lg:col-span-1 space-y-8 flex flex-col">
          {/* Admissions Chart Card */}
          <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 flex-1 flex flex-col overflow-hidden min-h-[420px]">
             {/* Gradient Top Border */}
             <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500"></div>
             
             {/* Header with Controls */}
             <div className="p-5 border-b border-gray-200/50 dark:border-gray-700/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                 <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500">
                      <svg className="h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800 dark:text-white">Admissions</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Patient flow analytics</p>
                    </div>
                    <button 
                        onClick={() => fetchChartData()} 
                        disabled={isLoadingChart}
                        className="p-2 rounded-xl text-gray-400 hover:text-sky-500 hover:bg-sky-500/10 transition-all"
                        title="Refresh Data"
                    >
                         <svg className={`h-4 w-4 ${isLoadingChart ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </button>
                 </div>
                 
                 <div className="flex items-center space-x-2">
                    {/* Period Toggle */}
                    <div className="flex bg-gray-100/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-xl p-1">
                        <button 
                            onClick={() => setPeriod('Weekly')}
                            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${period === 'Weekly' ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-lg shadow-sky-500/30' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            Week
                        </button>
                        <button 
                            onClick={() => setPeriod('Monthly')}
                            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${period === 'Monthly' ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-lg shadow-sky-500/30' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            Month
                        </button>
                    </div>
                    
                    {/* View Mode Toggle */}
                     <button 
                        onClick={() => setViewMode(viewMode === 'Chart' ? 'Table' : 'Chart')}
                        className="p-2 text-gray-500 hover:text-sky-500 hover:bg-sky-500/10 rounded-xl transition-all"
                        title={viewMode === 'Chart' ? 'View Details Table' : 'View Chart'}
                     >
                        {viewMode === 'Chart' ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7-4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2z" />
                            </svg>
                        ) : (
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                            </svg>
                        )}
                     </button>
                 </div>
             </div>

             {/* Chart/Table Content */}
             <div className="flex-1 p-4 relative overflow-y-auto">
                {viewMode === 'Chart' ? (
                     <AdmissionsChart data={chartData} />
                ) : (
                    <div className="w-full">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-gray-700">
                                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Day</th>
                                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Admissions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                                {chartData.map((point, index) => (
                                    <tr key={index} className="hover:bg-sky-500/5 transition-colors">
                                        <td className="px-4 py-3 font-semibold text-gray-800 dark:text-white">{point.day}</td>
                                        <td className="px-4 py-3 text-right">
                                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-sky-500/10 to-cyan-500/10 text-sky-600 dark:text-sky-400">
                                            {point.count}
                                          </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
             </div>
          </div>
          {showPredictor && <PrognosisPredictor />}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <OperationalPulse />
        {showPredictor && <CitizenAccountsPanel />}
      </div>
    </div>
  );
};

export default Dashboard;
