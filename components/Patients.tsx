import React, { useState, useMemo, useEffect, useCallback } from 'react';
import type { Patient, PatientVitals, VitalStatus } from '../types';
import { patientsApi } from '../services/api';

// Re-using logic from PatientVitalsCard for consistency
const getStatus = (vitals: PatientVitals): VitalStatus => {
  if (vitals.heartRate > 100 || vitals.heartRate < 60 || vitals.spO2 < 94 || vitals.temperature > 38.0) {
    return 'Critical';
  }
  if (vitals.heartRate > 90 || vitals.spO2 < 96 || vitals.temperature > 37.5) {
    return 'Warning';
  }
  return 'Stable';
};

const statusColors: { [key in VitalStatus]: { bg: string; text: string; dot: string; gradient: string } } = {
  Stable: { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500', gradient: 'from-emerald-500 to-green-500' },
  Warning: { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500', gradient: 'from-amber-500 to-orange-500' },
  Critical: { bg: 'bg-red-500/10', text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500', gradient: 'from-red-500 to-rose-500' },
};

const AddPatientModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onAddPatient: (patient: Omit<Patient, 'id' | 'status' | 'avatarUrl'> & PatientVitals) => void;
}> = ({ isOpen, onClose, onAddPatient }) => {
  const [formData, setFormData] = useState({
    name: '',
    age: 0,
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    room: '',
    phone: '',
    address: '',
    specialist: '',
    heartRate: 80,
    spO2: 98,
    temperature: 37.0,
  });
  
  const inputStyles = "w-full p-3 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-all duration-300";


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // Check if the target is an input of type 'number' to correctly parse the value.
    const isNumberInput = e.target instanceof HTMLInputElement && e.target.type === 'number';
    setFormData(prev => ({
      ...prev,
      [name]: isNumberInput ? parseFloat(value) || 0 : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddPatient(formData);
    // Reset form for next entry
    setFormData({
        name: '',
        age: 0,
        gender: 'Male',
        room: '',
        phone: '',
        address: '',
        specialist: '',
        heartRate: 80,
        spO2: 98,
        temperature: 37.0,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center transition-opacity duration-300" aria-modal="true" role="dialog">
      <div className="relative bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-2xl p-8 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto border border-gray-200/50 dark:border-gray-700/50 animate-slide-up">
        {/* Gradient Top Border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500 rounded-t-2xl"></div>
        
        <h2 className="text-2xl font-bold font-display mb-6 bg-gradient-to-r from-gray-800 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Add New Patient</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label htmlFor="name" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Full Name</label>
                <input type="text" name="name" id="name" value={formData.name} onChange={handleChange} required className={inputStyles}/>
            </div>
            <div>
                <label htmlFor="age" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Age</label>
                <input type="number" name="age" id="age" value={formData.age} onChange={handleChange} required className={inputStyles}/>
            </div>
            <div>
                <label htmlFor="gender" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Gender</label>
                <select name="gender" id="gender" value={formData.gender} onChange={handleChange} className={inputStyles}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                </select>
            </div>
             <div>
                <label htmlFor="room" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Room No.</label>
                <input type="text" name="room" id="room" value={formData.room} onChange={handleChange} required className={inputStyles}/>
            </div>
            <div>
                <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Phone Number</label>
                <input type="tel" name="phone" id="phone" value={formData.phone} onChange={handleChange} required className={inputStyles}/>
            </div>
            <div>
                <label htmlFor="specialist" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Assigned Specialist</label>
                <input type="text" name="specialist" id="specialist" value={formData.specialist} onChange={handleChange} placeholder="e.g., Dr. Smith (Cardiology)" required className={inputStyles}/>
            </div>
            <div className="sm:col-span-2">
                <label htmlFor="address" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Address</label>
                <input type="text" name="address" id="address" value={formData.address} onChange={handleChange} required className={inputStyles}/>
            </div>
          </div>
           <fieldset className="p-5 border border-gray-200/50 dark:border-gray-700/50 rounded-xl bg-gradient-to-br from-sky-500/5 to-purple-500/5">
                <legend className="px-3 text-sm font-bold text-gray-700 dark:text-gray-300">Initial Vitals</legend>
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
                    <div>
                        <label htmlFor="heartRate" className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Heart Rate (bpm)</label>
                        <input type="number" name="heartRate" id="heartRate" value={formData.heartRate} onChange={handleChange} required className={inputStyles}/>
                    </div>
                    <div>
                        <label htmlFor="spO2" className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">SpO2 (%)</label>
                        <input type="number" name="spO2" id="spO2" value={formData.spO2} onChange={handleChange} required className={inputStyles}/>
                    </div>
                    <div>
                        <label htmlFor="temperature" className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Temperature (°C)</label>
                        <input type="number" step="0.1" name="temperature" id="temperature" value={formData.temperature} onChange={handleChange} required className={inputStyles}/>
                    </div>
                 </div>
           </fieldset>
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold transition-all duration-300 hover:shadow-lg">Cancel</button>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-bold shadow-lg shadow-sky-500/30 hover:shadow-xl hover:shadow-sky-500/40 transition-all duration-300 active:scale-95">Save Patient</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PatientDetailModal: React.FC<{ patient: Patient; onClose: () => void; }> = ({ patient, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4 transition-opacity duration-300" aria-modal="true" role="dialog">
            <div className="relative bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-2xl p-8 w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col border border-gray-200/50 dark:border-gray-700/50 animate-slide-up">
                {/* Gradient Top Border */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500 rounded-t-2xl"></div>
                
                <div className="flex justify-between items-center border-b border-gray-200/50 dark:border-gray-700/50 pb-4 mb-6">
                    <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-gray-800 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">Patient Details</h2>
                    <button onClick={onClose} className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-5">
                            <div className="flex flex-col items-center">
                                <div className="h-28 w-28 rounded-2xl bg-gradient-to-br from-sky-500 via-purple-500 to-pink-500 flex items-center justify-center ring-4 ring-sky-500/30 shadow-xl shadow-sky-500/20">
                                    <span className="text-4xl font-bold text-white">{patient.name.charAt(0).toUpperCase()}</span>
                                </div>
                                <h3 className="text-2xl font-bold mt-4 text-gray-800 dark:text-white">{patient.name}</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{patient.id} • Room {patient.room}</p>
                            </div>
                            <div className="space-y-3 text-sm p-5 bg-gradient-to-br from-gray-50 to-white dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700/50">
                                <div className="flex justify-between">
                                    <span className="font-semibold text-gray-500 dark:text-gray-400">Age:</span>
                                    <span className="font-bold text-gray-800 dark:text-gray-200">{patient.age}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-semibold text-gray-500 dark:text-gray-400">Gender:</span>
                                    <span className="font-bold text-gray-800 dark:text-gray-200">{patient.gender}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-semibold text-gray-500 dark:text-gray-400">Phone:</span>
                                    <a href={`tel:${patient.phone}`} className="text-sky-500 hover:text-sky-600 font-bold">{patient.phone}</a>
                                </div>
                                 <div className="flex flex-col">
                                    <span className="font-semibold text-gray-500 dark:text-gray-400">Address:</span>
                                    <span className="text-gray-800 dark:text-gray-200 mt-1">{patient.address}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-semibold text-gray-500 dark:text-gray-400">Specialist:</span>
                                    <span className="text-gray-800 dark:text-gray-200 mt-1">{patient.specialist}</span>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-2">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
                                    <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-bold text-gray-800 dark:text-white font-display">AI Diagnosis History</h3>
                            </div>
                            {patient.diagnosisHistory && patient.diagnosisHistory.length > 0 ? (
                                <ul className="space-y-4">
                                    {patient.diagnosisHistory.map((item, index) => (
                                        <li key={index} className="bg-gradient-to-br from-gray-50 to-white dark:from-gray-900/50 dark:to-gray-800/50 p-5 rounded-xl border border-gray-100 dark:border-gray-700/50 hover:shadow-lg transition-shadow">
                                            <p className="font-bold text-gray-700 dark:text-gray-300 mb-3 pb-3 border-b border-gray-100 dark:border-gray-700/50 flex items-center gap-2">
                                                <svg className="h-4 w-4 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                {new Date(item.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                            </p>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                <span className="font-bold text-gray-700 dark:text-gray-300">Symptoms:</span> {item.symptoms}
                                            </p>
                                            <div className="mt-4">
                                                <p className="font-bold text-sm text-gray-700 dark:text-gray-300 mb-2">Identified Conditions:</p>
                                                <div className="space-y-2">
                                                    {item.conditions.map((cond, cIndex) => (
                                                        <div key={cIndex} className="flex justify-between items-center text-sm p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700/50">
                                                            <span className="font-medium text-gray-800 dark:text-gray-200">{cond.disease}</span>
                                                            <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-sky-500/10 to-purple-500/10 text-sky-600 dark:text-sky-400">{cond.category}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-white dark:from-gray-900/50 dark:to-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700/50">
                                    <svg className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <p className="text-gray-500 dark:text-gray-400">No AI diagnosis history available</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const Patients: React.FC = () => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch patients from database on component mount
    const fetchPatients = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await patientsApi.getAll(searchTerm || undefined);
            // Transform data to match Patient type
            const transformedPatients: Patient[] = data.map((p: any) => ({
                id: p.patient_id || p.id,
                name: p.name,
                age: p.age,
                gender: p.gender,
                room: p.room || 'N/A',
                heartRate: p.heart_rate || p.heartRate || 80,
                spO2: p.spo2 || p.spO2 || 98,
                temperature: p.temperature || 37.0,
                status: getStatus({
                    heartRate: p.heart_rate || p.heartRate || 80,
                    spO2: p.spo2 || p.spO2 || 98,
                    temperature: p.temperature || 37.0
                }),
                phone: p.phone || '',
                address: p.address || '',
                specialist: p.specialist || '',
                avatarUrl: p.avatar_url || p.avatarUrl || `https://randomuser.me/api/portraits/${p.gender === 'Female' ? 'women' : 'men'}/${Math.floor(Math.random() * 99)}.jpg`,
                diagnosisHistory: p.diagnosis_history || p.diagnosisHistory || []
            }));
            setPatients(transformedPatients);
        } catch (err) {
            console.error('Failed to fetch patients:', err);
            setError('Failed to load patients. Backend may be offline.');
            // Use fallback mock data if backend is unavailable
            setPatients([]);
        } finally {
            setIsLoading(false);
        }
    }, [searchTerm]);

    useEffect(() => {
        fetchPatients();
    }, [fetchPatients]);

    const filteredPatients = useMemo(() => {
        const lowercasedTerm = searchTerm.toLowerCase();
        if (!lowercasedTerm) return patients;

        return patients.filter(patient => 
            patient.name.toLowerCase().includes(lowercasedTerm) ||
            patient.id.toLowerCase().includes(lowercasedTerm) ||
            patient.room.toLowerCase().includes(lowercasedTerm) ||
            (patient.phone && patient.phone.includes(searchTerm)) ||
            (patient.specialist && patient.specialist.toLowerCase().includes(lowercasedTerm))
        );
    }, [patients, searchTerm]);

    const handleAddPatient = async (patientData: Omit<Patient, 'id' | 'status' | 'avatarUrl'> & PatientVitals) => {
        try {
            const vitals = { heartRate: patientData.heartRate, spO2: patientData.spO2, temperature: patientData.temperature };
            const newPatientData = {
                name: patientData.name,
                age: patientData.age,
                gender: patientData.gender,
                room: patientData.room,
                phone: patientData.phone,
                address: patientData.address,
                specialist: patientData.specialist,
                heart_rate: vitals.heartRate,
                spo2: vitals.spO2,
                temperature: vitals.temperature,
                status: getStatus(vitals),
                avatar_url: `https://randomuser.me/api/portraits/${patientData.gender === 'Female' ? 'women' : 'men'}/${Math.floor(Math.random() * 99)}.jpg`
            };
            
            await patientsApi.create(newPatientData);
            await fetchPatients(); // Refresh the list from database
            setIsModalOpen(false);
        } catch (err) {
            console.error('Failed to add patient:', err);
            alert('Failed to add patient. Please try again.');
        }
    };

    const handleDeletePatient = async (patientId: string) => {
        if (window.confirm('Are you sure you want to remove this patient?')) {
            try {
                await patientsApi.delete(patientId);
                await fetchPatients(); // Refresh the list from database
            } catch (err) {
                console.error('Failed to delete patient:', err);
                alert('Failed to delete patient. Please try again.');
            }
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <div className="relative">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-sky-500/20"></div>
                    <div className="absolute top-0 left-0 animate-spin rounded-full h-16 w-16 border-t-4 border-sky-500"></div>
                </div>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Loading patients...</p>
            </div>
        );
    }


    return (
        <div className="space-y-6 animate-slide-up">
            <AddPatientModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddPatient={handleAddPatient} />
            {selectedPatient && <PatientDetailModal patient={selectedPatient} onClose={() => setSelectedPatient(null)} />}
            
            {error && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center">
                        <div className="p-2 rounded-lg bg-amber-500/20 mr-3">
                            <svg className="h-5 w-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <span className="text-amber-700 dark:text-amber-300 font-medium flex-1">{error}</span>
                        <button onClick={fetchPatients} className="px-4 py-1.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30 font-bold transition-all">
                            Retry
                        </button>
                    </div>
                </div>
            )}
            
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold font-display bg-gradient-to-r from-gray-800 via-gray-700 to-gray-600 dark:from-white dark:via-gray-100 dark:to-gray-300 bg-clip-text text-transparent">Patient Management</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage and monitor all registered patients</p>
                </div>
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="w-full sm:w-auto bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-sky-500/30 hover:shadow-xl hover:shadow-sky-500/40 active:scale-95 transition-all duration-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                    <span>Add New Patient</span>
                </button>
            </div>

            {/* Search Box */}
            <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-2 rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50">
                <div className="absolute left-5 top-1/2 -translate-y-1/2">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
                 <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-transparent focus:outline-none text-gray-800 dark:text-white placeholder-gray-400"
                    placeholder="Search patients by name, ID, room, phone, or specialist..."
                    aria-label="Search Patients"
                />
            </div>
            
            {/* Patients Table */}
            <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden">
                {/* Gradient Top Border */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500"></div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-900/30">
                                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Patient Profile</th>
                                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Age</th>
                                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Room</th>
                                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assigned Specialist</th>
                                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                                <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                            {filteredPatients.map(patient => {
                                const color = statusColors[patient.status];
                                return (
                                    <tr key={patient.id} className="hover:bg-sky-500/5 dark:hover:bg-sky-500/10 transition-colors duration-200">
                                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${color.gradient} flex items-center justify-center mr-4 flex-shrink-0 shadow-lg`}>
                                                    <span className="text-lg font-bold text-white">{patient.name.charAt(0).toUpperCase()}</span>
                                                </div>
                                                <div>
                                                    <div className="font-bold text-base">{patient.name}</div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">{patient.id} • {patient.gender}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-gray-700 dark:text-gray-300">{patient.age}</td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 font-semibold text-xs">
                                                {patient.room}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{patient.specialist}</td>
                                        <td className="px-6 py-4">
                                             <div className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold ${color.bg} ${color.text}`}>
                                                <span className={`h-2 w-2 rounded-full mr-2 ${color.dot} ${patient.status === 'Critical' ? 'animate-pulse' : ''}`}></span>
                                                {patient.status}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right space-x-2">
                                            <button onClick={() => setSelectedPatient(patient)} className="px-4 py-1.5 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold hover:bg-sky-500/20 transition-all text-xs">View</button>
                                            <button onClick={() => handleDeletePatient(patient.id)} className="px-4 py-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 font-bold hover:bg-red-500/20 transition-all text-xs">Delete</button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                 {filteredPatients.length === 0 && (
                    <div className="text-center py-16">
                        <svg className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300">No Patients Found</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">No patients match your search criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Patients;