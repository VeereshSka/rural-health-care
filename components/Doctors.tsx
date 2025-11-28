
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import type { Doctor } from '../types';
import { doctorsApi } from '../services/api';

const statusColors: { [key in Doctor['status']]: { bg: string; text: string; dot: string } } = {
  Available: { bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-700 dark:text-green-300', dot: 'bg-green-500' },
  'On Call': { bg: 'bg-yellow-100 dark:bg-yellow-900/50', text: 'text-yellow-700 dark:text-yellow-300', dot: 'bg-yellow-500' },
  Busy: { bg: 'bg-red-100 dark:bg-red-900/50', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-500' },
};

const DoctorCard: React.FC<{ doctor: Doctor; onBookAppointment: (doctor: Doctor) => void }> = ({ doctor, onBookAppointment }) => {
    const color = statusColors[doctor.status];
    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden text-center flex flex-col">
            <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{doctor.name}</h3>
                <p className="text-sky-500 dark:text-sky-400 font-medium">{doctor.specialty}</p>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                     <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                   </svg>
                   {doctor.location}
                </p>
                <div className={`mt-3 inline-flex items-center px-3 py-1 text-sm font-semibold rounded-full ${color.bg} ${color.text}`}>
                  <span className={`h-2.5 w-2.5 rounded-full mr-2 ${color.dot}`}></span>
                  {doctor.status}
                </div>
            </div>
            <div className="mt-auto p-4 bg-gray-50 dark:bg-gray-700/50 flex space-x-2">
                <button 
                    onClick={() => onBookAppointment(doctor)}
                    className="flex-1 w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-3 text-sm rounded-lg shadow-md hover:shadow-lg active:scale-95 transition-all">
                    Book Appointment
                </button>
                <a 
                    href={`tel:${doctor.phone}`}
                    className="flex-1 w-full bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-3 text-sm rounded-lg shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center space-x-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                    </svg>
                    <span>Call</span>
                </a>
            </div>
        </div>
    );
};

interface DoctorsProps {
  onBookAppointment: (doctor: Doctor) => void;
  userLocation: string | null;
}

const Doctors: React.FC<DoctorsProps> = ({ onBookAppointment, userLocation }) => {
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [specialtyFilter, setSpecialtyFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState<'All' | Doctor['status']>('All');
    const [locationFilter, setLocationFilter] = useState('All');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const specialties = useMemo(() => ['All', ...Array.from(new Set(doctors.map(d => d.specialty)))], [doctors]);
    const statuses: Array<'All' | Doctor['status']> = ['All', 'Available', 'On Call', 'Busy'];
    const locations = useMemo(() => ['All', ...Array.from(new Set(doctors.map(d => d.location)))], [doctors]);

    const inputStyles = "w-full p-3 bg-gray-100 dark:bg-gray-700/50 border-b-2 border-gray-300 dark:border-gray-600 rounded-t-lg focus:outline-none focus:ring-0 focus:border-sky-500 transition-colors";

    // Fetch doctors from API
    const fetchDoctors = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await doctorsApi.getAll();
            const transformedDoctors: Doctor[] = data.map((d: any) => ({
                id: d.doctor_id || d.id,
                name: d.name,
                specialty: d.specialty,
                status: d.status || 'Available',
                avatarUrl: d.avatar_url || d.avatarUrl || `https://randomuser.me/api/portraits/${Math.random() > 0.5 ? 'women' : 'men'}/${Math.floor(Math.random() * 99)}.jpg`,
                location: d.location || 'Mangalore',
                phone: d.phone || '',
            }));
            setDoctors(transformedDoctors);
        } catch (err) {
            console.error('Failed to fetch doctors:', err);
            setError('Failed to load doctors. Please check if the backend is running.');
            setDoctors([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDoctors();
    }, [fetchDoctors]);

    useEffect(() => {
        if (userLocation) {
          const matchedLocation = locations.find(loc => loc !== 'All' && userLocation.toLowerCase().includes(loc.toLowerCase()));
          if (matchedLocation) {
            setLocationFilter(matchedLocation);
          }
        }
    }, [userLocation, locations]);

    const filteredDoctors = useMemo(() => {
        return doctors.filter(doctor => {
            const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) || doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesSpecialty = specialtyFilter === 'All' || doctor.specialty === specialtyFilter;
            const matchesStatus = statusFilter === 'All' || doctor.status === statusFilter;
            const matchesLocation = locationFilter === 'All' || doctor.location === locationFilter;
            return matchesSearch && matchesSpecialty && matchesStatus && matchesLocation;
        });
    }, [doctors, searchTerm, specialtyFilter, statusFilter, locationFilter]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Doctor Directory</h2>
                <button 
                    onClick={fetchDoctors}
                    disabled={isLoading}
                    className="text-sky-500 hover:text-sky-600 disabled:text-gray-400 p-2"
                    title="Refresh doctors"
                >
                    <svg className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                </button>
            </div>
            
            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}
            
            <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <div className="lg:col-span-1">
                        <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Search by Name/Specialty</label>
                        <input
                            type="text"
                            id="search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={inputStyles}
                            placeholder="e.g., Dr. Rao or Cardiology"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="specialty" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Filter by Specialty</label>
                         <select
                            id="specialty"
                            value={specialtyFilter}
                            onChange={(e) => setSpecialtyFilter(e.target.value)}
                            className={inputStyles}
                        >
                            {specialties.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Filter by Location</label>
                         <select
                            id="location"
                            value={locationFilter}
                            onChange={(e) => setLocationFilter(e.target.value)}
                            className={inputStyles}
                        >
                            {locations.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                    </div>
                    <div className="lg:col-span-1">
                       <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Filter by Status</label>
                        <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-700/50 p-1">
                            {statuses.map(status => (
                                <button
                                    key={status}
                                    onClick={() => setStatusFilter(status)}
                                    className={`w-full py-1.5 text-sm font-semibold rounded-md transition-colors ${statusFilter === status ? 'bg-sky-500 text-white shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredDoctors.length > 0 ? (
                    filteredDoctors.map(doctor => <DoctorCard key={doctor.id} doctor={doctor} onBookAppointment={onBookAppointment} />)
                ) : (
                    <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-12">
                        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300">No Doctors Found</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">Try adjusting your search or filter criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Doctors;
