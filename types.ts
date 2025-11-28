
export type Page = 'Dashboard' | 'Patients' | 'Doctors' | 'Appointments' | 'Pharmacy' | 'Settings' | 'My Location';

export type UserRole = 'admin' | 'citizen';

export interface Profile {
  name: string;
  title: string;
  email: string;
  phone: string;
  avatarUrl: string;
}

export interface PatientVitals {
  heartRate: number;
  spO2: number;
  temperature: number;
}

export type VitalStatus = 'Stable' | 'Warning' | 'Critical';

export interface DiagnosisResult {
  disease: string;
  category: string;
}

export interface DiagnosisHistoryItem {
  date: string;
  symptoms: string;
  conditions: DiagnosisResult[];
}

export interface Patient extends PatientVitals {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  room: string;
  status: VitalStatus;
  phone?: string;
  address?: string;
  specialist?: string;
  avatarUrl?: string;
  diagnosisHistory?: DiagnosisHistoryItem[];
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  status: 'Available' | 'On Call' | 'Busy';
  avatarUrl: string;
  location: string;
  phone: string;
}

export interface RosterDoctor extends Doctor {
  hospital: string;
  city: string;
  state: string;
  mode: 'In-Person' | 'Teleconsult';
  languages: string[];
  rating: number;
}

export interface Appointment {
  id: string;
  patientName: string;
  doctorName: string;
  date: string;
  time: string;
  reason: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface Medicine {
  id: string;
  name: string;
  brand: string;
  stock: number;
  price: number;
  expiryDate: string;
  // FIX: Updated location type to match data used in Pharmacy.tsx.
  location: 'Mangalore' | 'Shivamogga';
}

export interface MedicalFacility {
  title: string;
  uri: string;
}

export interface PrognosisResult {
  predictedCondition: string;
  confidenceScore: number;
  recommendedSolution: string;
}

export interface HospitalBooking {
  id: string;
  patientName: string;
  hospitalName: string;
  amount: number;
  bookingDate: string;
  status: 'Confirmed';
}

// FIX: Added Invoice and InvoiceItem types for use in HospitalPayments.tsx.
export interface InvoiceItem {
  description: string;
  cost: number;
}

export interface Invoice {
  id: string;
  patientName: string;
  date: string;
  amount: number;
  status: 'Paid' | 'Due' | 'Overdue';
  items: InvoiceItem[];
}

export interface AdmissionDataPoint {
  day: string;
  count: number;
}

export interface CredentialMeta {
  channel: 'SMS' | 'IVR' | 'In-Person';
  lastUpdated: string;
  lastResetBy: string;
}

export interface CitizenProfile {
  citizenId: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  village: string;
  district: string;
  phone: string;
  emergencyContact: string;
  householdId: string;
  insuranceId?: string;
  assignedDoctor: string;
  assignedWorker: string;
  lastVisit: string;
  nextVisit: string;
  chronicConditions: string[];
  credentials: CredentialMeta;
}

export interface CareTask {
  id: string;
  title: string;
  description: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  dueDate: string;
}

export interface CitizenAppointmentSummary {
  id: string;
  facility: string;
  doctor: string;
  date: string;
  window: string;
  status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled';
  channel: 'In-Person' | 'Teleconsult';
}

export interface SupportChannel {
  label: string;
  value: string;
  type: 'Phone' | 'WhatsApp' | 'SMS';
  availability: string;
}

export interface CitizenVitals {
  glucose?: string;
  bloodPressure?: string;
  pulse?: string;
  lastSynced?: string;
}

export interface CitizenAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  village?: string;
  district?: string;
  householdId?: string;
  insuranceId?: string;
  preferredFacility?: string;
  latitude?: number;
  longitude?: number;
  vitals?: CitizenVitals;
  assignedDoctor?: string;
  assignedWorker?: string;
  nextVisit?: string;
}