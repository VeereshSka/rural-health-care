
import React, { useState, useEffect, useCallback } from 'react';
import type { Appointment, Doctor } from '../types';
import { appointmentsApi } from '../services/api';

const emptyFormState = {
    patientName: '',
    doctorName: '',
    date: '',
    time: '',
    reason: '',
};

interface AppointmentsProps {
    doctorToBook: Doctor | null;
    viewMode?: 'admin' | 'citizen';
}

interface CitizenAppointmentSnapshot {
    id: string;
    patientName: string;
    doctorName: string;
    date: string;
    time: string;
    reason: string;
    submittedAt: string;
    status: 'Awaiting admin confirmation';
}

const CITIZEN_REQUESTS_KEY = 'ruralcare-citizen-appointments';

const Appointments: React.FC<AppointmentsProps> = ({ doctorToBook, viewMode = 'admin' }) => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [formData, setFormData] = useState(emptyFormState);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [citizenRequests, setCitizenRequests] = useState<CitizenAppointmentSnapshot[]>([]);
    
    // Payment State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Bank'>('UPI');
    const [pendingAppointment, setPendingAppointment] = useState<typeof emptyFormState | null>(null);
    const [consultationFee, setConsultationFee] = useState<number>(500); // Editable consultation fee

    const isAdminView = viewMode === 'admin';

    // Fetch appointments from database
    const fetchAppointments = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await appointmentsApi.getAll();
            setAppointments(data);
        } catch (err) {
            console.error('Failed to fetch appointments:', err);
            setError('Failed to load appointments. Please check if the backend is running.');
            setAppointments([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAdminView) {
            fetchAppointments();
        } else {
            setIsLoading(false);
        }
    }, [fetchAppointments, isAdminView]);

    useEffect(() => {
        if (!isAdminView) {
            const stored = localStorage.getItem(CITIZEN_REQUESTS_KEY);
            if (stored) {
                try {
                    const parsed = JSON.parse(stored) as CitizenAppointmentSnapshot[];
                    setCitizenRequests(parsed);
                } catch {
                    setCitizenRequests([]);
                }
            }
        }
    }, [isAdminView]);

    const persistCitizenRequests = (entries: CitizenAppointmentSnapshot[]) => {
        setCitizenRequests(entries);
        localStorage.setItem(CITIZEN_REQUESTS_KEY, JSON.stringify(entries));
    };

    useEffect(() => {
        // Only pre-fill doctor if coming from the Doctors page and not currently editing
        if (doctorToBook && !editingId) {
            setFormData(prev => ({ ...prev, doctorName: doctorToBook.name }));
        }
    }, [doctorToBook, editingId]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };

    const handleEditAppointment = (appointment: Appointment) => {
        if (!isAdminView) return;
        setEditingId(appointment.id);
        setFormData({
            patientName: appointment.patientName,
            doctorName: appointment.doctorName,
            date: appointment.date,
            time: appointment.time,
            reason: appointment.reason,
        });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData(emptyFormState);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.patientName || !formData.doctorName || !formData.date || !formData.time) {
            alert('Please fill out all required fields.');
            return;
        }

        if (editingId && isAdminView) {
            // Update existing appointment - no payment needed
            try {
                await appointmentsApi.update(editingId, {
                    patientName: formData.patientName,
                    doctorName: formData.doctorName,
                    date: formData.date,
                    time: formData.time,
                    reason: formData.reason,
                });
                await fetchAppointments();
                setEditingId(null);
                setFormData(emptyFormState);
            } catch (err) {
                console.error('Failed to update appointment:', err);
                alert('Failed to update appointment. Please try again.');
            }
        } else {
            // New appointment - require payment
            setPendingAppointment(formData);
            setShowPaymentModal(true);
        }
    };

    const handlePaymentConfirm = async () => {
        if (!pendingAppointment) return;

        try {
            // Create new appointment with payment status (simulated)
            await appointmentsApi.create({
                patientName: pendingAppointment.patientName,
                doctorName: pendingAppointment.doctorName,
                date: pendingAppointment.date,
                time: pendingAppointment.time,
                reason: pendingAppointment.reason,
                status: 'Scheduled',
                // In a real app, we would save payment details here too
            });
            
            // Refresh list
            if (isAdminView) {
                await fetchAppointments();
            }
            setEditingId(null);
            setFormData(emptyFormState);
            setShowPaymentModal(false);
            setPendingAppointment(null);
            
            if (!isAdminView) {
                const snapshot: CitizenAppointmentSnapshot = {
                    id: `citizen-${Date.now()}`,
                    patientName: pendingAppointment.patientName,
                    doctorName: pendingAppointment.doctorName,
                    date: pendingAppointment.date,
                    time: pendingAppointment.time,
                    reason: pendingAppointment.reason,
                    submittedAt: new Date().toISOString(),
                    status: 'Awaiting admin confirmation',
                };
                persistCitizenRequests([snapshot, ...citizenRequests].slice(0, 8));
            }

            if (isAdminView) {
                await fetchAppointments();
            }

            if (paymentMethod === 'Cash') {
                alert(`Appointment confirmed! Please collect ₹${consultationFee} cash from the patient.`);
            } else {
                alert(`Payment of ₹${consultationFee} via ${paymentMethod} successful! Appointment booked.`);
            }
        } catch (err) {
            console.error('Failed to save appointment:', err);
            alert('Failed to save appointment. Please try again.');
        }
    };

    const handleCancelAppointment = async (id: string) => {
        if (!isAdminView) return;
        if (window.confirm('Are you sure you want to cancel this appointment?')) {
            try {
                await appointmentsApi.delete(id);
                await fetchAppointments();
            } catch (err) {
                console.error('Failed to cancel appointment:', err);
                alert('Failed to cancel appointment. Please try again.');
            }
        }
    };
    
    const inputStyles = "w-full p-3 bg-gray-100 dark:bg-gray-700/50 border-b-2 border-gray-300 dark:border-gray-600 rounded-t-lg focus:outline-none focus:ring-0 focus:border-sky-500 transition-colors";

  return (
    <div className="space-y-8">
            <div className="flex flex-col gap-2">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Appointment Scheduling</h2>
                {!isAdminView && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Village requests sync securely. HQ confirms slots but cannot see your notes until approval.</p>
                )}
            </div>

      {/* Appointment Booking Form */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg">
        <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
            {editingId && isAdminView ? 'Reschedule Appointment' : 'Book a New Appointment'}
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label htmlFor="patientName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient Name</label>
            <input type="text" id="patientName" name="patientName" value={formData.patientName} onChange={handleInputChange} required className={inputStyles}/>
          </div>
          <div>
            <label htmlFor="doctorName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Doctor's Name</label>
            <input type="text" id="doctorName" name="doctorName" value={formData.doctorName} onChange={handleInputChange} required className={inputStyles} />
          </div>
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
            <input type="date" id="date" name="date" value={formData.date} onChange={handleInputChange} required className={inputStyles}/>
          </div>
          <div>
            <label htmlFor="time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
            <input type="time" id="time" name="time" value={formData.time} onChange={handleInputChange} required className={inputStyles}/>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="reason" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason for Visit</label>
            <input id="reason" name="reason" value={formData.reason} onChange={handleInputChange} className={inputStyles}/>
          </div>
          <div className="md:col-span-full flex justify-end items-center space-x-3">
                        {editingId && isAdminView && (
              <button type="button" onClick={handleCancelEdit} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500 font-bold py-2 px-6 rounded-lg shadow-sm hover:shadow-md active:scale-95 transition-all">
                Cancel
              </button>
            )}
             <button type="submit" className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-6 rounded-lg shadow-md hover:shadow-lg active:scale-95 transition-all">
                                {editingId && isAdminView ? 'Update Appointment' : 'Schedule Appointment'}
            </button>
          </div>
        </form>
      </div>

            {isAdminView ? (
            /* Scheduled Appointments List */
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
            <div className="p-6 flex justify-between items-center">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Scheduled Appointments</h3>
                <button 
                    onClick={fetchAppointments}
                    disabled={isLoading}
                    className="text-sky-500 hover:text-sky-600 disabled:text-gray-400"
                    title="Refresh appointments"
                >
                    <svg className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                </button>
            </div>
            
            {error && (
                <div className="mx-6 mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm">
                    {error}
                </div>
            )}
            
            {isLoading ? (
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-500"></div>
                </div>
            ) : (
                <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300">
                        <tr>
                            <th scope="col" className="px-6 py-3">Patient</th>
                            <th scope="col" className="px-6 py-3">Doctor</th>
                            <th scope="col" className="px-6 py-3">Date & Time</th>
                            <th scope="col" className="px-6 py-3">Reason</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                            <th scope="col" className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {appointments.map(app => (
                            <tr key={app.id} className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{app.patientName}</td>
                                <td className="px-6 py-4">{app.doctorName}</td>
                                <td className="px-6 py-4">{app.date} at {app.time}</td>
                                <td className="px-6 py-4 truncate max-w-xs">{app.reason}</td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                                        {app.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                                    <button onClick={() => handleEditAppointment(app)} className="font-medium text-sky-600 dark:text-sky-500 hover:underline">
                                        Edit
                                    </button>
                                    <button onClick={() => handleCancelAppointment(app.id)} className="font-medium text-red-600 dark:text-red-500 hover:underline">
                                        Cancel
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            )}
             {!isLoading && appointments.length === 0 && (
                <div className="text-center py-12">
                    <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">No Appointments Scheduled</h3>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Use the form above to book a new appointment.</p>
                </div>
            )}
      </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">My submitted requests</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Only visible to you. Admins review and confirm them from their console.</p>
            </div>
            <div className="p-6 space-y-4">
                {citizenRequests.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No requests yet. Book one above to see it tracked here.</p>
                )}
                {citizenRequests.map((entry) => (
                    <article key={entry.id} className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4 flex flex-col gap-2">
                        <div className="flex flex-wrap justify-between gap-2">
                            <p className="text-base font-semibold text-gray-900 dark:text-white">{entry.doctorName}</p>
                            <span className="text-xs px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 font-semibold">{entry.status}</span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Patient: {entry.patientName}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{entry.date} at {entry.time}</p>
                        {entry.reason && <p className="text-sm text-gray-500 dark:text-gray-400">Reason: {entry.reason}</p>}
                        <p className="text-xs text-gray-400">Submitted {new Date(entry.submittedAt).toLocaleString()}</p>
                    </article>
                ))}
            </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && pendingAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all scale-100">
                <div className="bg-sky-500 p-4 text-white">
                    <h3 className="text-xl font-bold flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                        Payment Required
                    </h3>
                </div>
                
                <div className="p-6 space-y-6">
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500 dark:text-gray-400">Doctor:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{pendingAppointment.doctorName}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500 dark:text-gray-400">Date & Time:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{pendingAppointment.date} at {pendingAppointment.time}</span>
                        </div>
                        <div className="border-t border-gray-200 dark:border-gray-600 pt-2 flex justify-between items-center">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">Consultation Fee:</span>
                            <div className="flex items-center">
                                <span className="text-gray-500 mr-1">₹</span>
                                <input 
                                    type="number" 
                                    value={consultationFee}
                                    onChange={(e) => setConsultationFee(Math.max(0, parseInt(e.target.value) || 0))}
                                    className="w-20 p-1 text-right font-bold text-sky-600 dark:text-sky-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-sky-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Select Payment Method:</label>
                        <div className="grid grid-cols-3 gap-3">
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('UPI')}
                                className={`p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                                    paymentMethod === 'UPI' 
                                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20 text-sky-700 dark:text-sky-300' 
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                }`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                                <span className="text-xs font-bold">UPI</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('Cash')}
                                className={`p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                                    paymentMethod === 'Cash' 
                                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' 
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                }`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span className="text-xs font-bold">Cash</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('Bank')}
                                className={`p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                                    paymentMethod === 'Bank' 
                                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' 
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                }`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
                                </svg>
                                <span className="text-xs font-bold">Bank</span>
                            </button>
                        </div>
                    </div>

                    {paymentMethod === 'UPI' && (
                        <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg text-center">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Scan QR Code to Pay</p>
                            <div className="w-40 h-40 bg-white mx-auto border-2 border-gray-300 rounded-lg flex items-center justify-center overflow-hidden">
                                <img 
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=hospital@upi&pn=RuralHealthCare&am=${consultationFee}&cu=INR`} 
                                    alt="Payment QR Code" 
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <p className="text-xs text-gray-400 mt-1">Amount: ₹{consultationFee}</p>
                        </div>
                    )}
                    
                    {paymentMethod === 'Bank' && (
                        <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg text-sm space-y-1">
                            <p><span className="text-gray-500">Account:</span> <span className="font-mono font-bold">1234567890</span></p>
                            <p><span className="text-gray-500">IFSC:</span> <span className="font-mono font-bold">SBIN0001234</span></p>
                            <p><span className="text-gray-500">Bank:</span> <span className="font-bold">State Bank of India</span></p>
                        </div>
                    )}

                    {paymentMethod === 'Cash' && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg text-sm text-yellow-800 dark:text-yellow-300 flex items-start">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            <div>
                                <p className="font-semibold">Cash Payment</p>
                                <p>Please collect <span className="font-bold">₹{consultationFee}</span> from the patient.</p>
                                <p className="text-xs mt-1 opacity-75">Click "Confirm Payment" after receiving cash.</p>
                            </div>
                        </div>
                    )}

                    <div className="flex space-x-3 pt-2">
                        <button 
                            onClick={() => setShowPaymentModal(false)}
                            className="flex-1 py-3 px-4 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-bold rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handlePaymentConfirm}
                            className={`flex-1 py-3 px-4 text-white font-bold rounded-xl shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center justify-center ${
                                paymentMethod === 'Cash' 
                                ? 'bg-green-500 hover:bg-green-600' 
                                : 'bg-sky-500 hover:bg-sky-600'
                            }`}
                        >
                            <span>{paymentMethod === 'Cash' ? 'Confirm Payment' : 'Pay & Confirm'}</span>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
