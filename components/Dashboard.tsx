
import React, { useEffect, useState } from 'react';
import PrognosisPredictor from './PrognosisPredictor';
import ClinicLocator from './HospitalLocator';
import HospitalBooking from './HospitalBooking';
import AdmissionsChart from './AdmissionsChart';
import type { AdmissionDataPoint } from '../types';
import { getAdmissionTrends } from '../services/geminiService';

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactElement }> = ({ title, value, icon }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
    <div className="flex items-center justify-between">
        <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
            <p className="text-3xl font-bold font-display text-gray-800 dark:text-white">{value}</p>
        </div>
        <div className="bg-sky-100 dark:bg-sky-900/50 p-4 rounded-full">
            {icon}
        </div>
    </div>
  </div>
);

const BackendStatusIndicator: React.FC = () => (
    <div className="hidden md:flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-full border border-green-200 dark:border-green-800/50">
        <div className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
        </div>
        <span className="text-xs font-mono font-medium text-green-700 dark:text-green-400">Python Backend: Connected</span>
    </div>
);

const Dashboard: React.FC = () => {
    const [chartData, setChartData] = useState<AdmissionDataPoint[]>([]);
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [period, setPeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
    const [viewMode, setViewMode] = useState<'Chart' | 'Table'>('Chart');

    const fetchData = async () => {
        setIsLoadingData(true);
        try {
            const data = await getAdmissionTrends(period);
            setChartData(data);
        } catch (error) {
            console.error("Failed to fetch dashboard data");
        } finally {
            setIsLoadingData(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [period]);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold font-display text-gray-800 dark:text-white">Dashboard Overview</h2>
        <BackendStatusIndicator />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Registered Patients" value="342" icon={<svg className="h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>} />
        <StatCard title="Available Workers" value="14" icon={<svg className="h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21v-2a6 6 0 00-12 0v2" /></svg>} />
        <StatCard title="Consultations" value="32" icon={<svg className="h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>} />
        <StatCard title="Home Visits" value="18" icon={<svg className="h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           <ClinicLocator />
           <HospitalBooking />
        </div>
        <div className="lg:col-span-1 space-y-8 flex flex-col">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg flex-1 flex flex-col relative overflow-hidden min-h-[420px]">
             
             {/* Header with Controls */}
             <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center gap-4">
                 <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Admissions</h3>
                    <button 
                        onClick={() => fetchData()} 
                        disabled={isLoadingData}
                        className="p-1 rounded-full text-gray-400 hover:text-sky-500 transition-colors"
                        title="Refresh Data"
                    >
                         <svg className={`h-4 w-4 ${isLoadingData ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </button>
                 </div>
                 
                 <div className="flex items-center space-x-2">
                    <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                        <button 
                            onClick={() => setPeriod('Weekly')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${period === 'Weekly' ? 'bg-white dark:bg-gray-600 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            Week
                        </button>
                        <button 
                            onClick={() => setPeriod('Monthly')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${period === 'Monthly' ? 'bg-white dark:bg-gray-600 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            Month
                        </button>
                    </div>
                     <button 
                        onClick={() => setViewMode(viewMode === 'Chart' ? 'Table' : 'Chart')}
                        className="p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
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

             <div className="flex-1 p-2 relative overflow-y-auto">
                {viewMode === 'Chart' ? (
                     <AdmissionsChart data={chartData} />
                ) : (
                    <div className="w-full">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
                                <tr>
                                    <th className="px-4 py-3">Day</th>
                                    <th className="px-4 py-3 text-right">Admissions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {chartData.map((point, index) => (
                                    <tr key={index} className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
                                        <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{point.day}</td>
                                        <td className="px-4 py-2 text-right">{point.count}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
             </div>
          </div>
          <PrognosisPredictor />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
