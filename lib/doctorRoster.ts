import type { RosterDoctor } from '../types';

const ROSTER_STORAGE_KEY = 'ruralcare-doctor-roster';
const ROSTER_EVENT = 'doctor-roster-updated';

const baseRoster: RosterDoctor[] = [
  {
    id: 'DOC-BLR-001',
    name: 'Dr. Ananya Shetty',
    specialty: 'Cardiology',
    status: 'Available',
    avatarUrl: 'https://randomuser.me/api/portraits/women/45.jpg',
    location: 'Bengaluru, Karnataka',
    phone: '+91 98450 10010',
    hospital: 'NIMHANS Cardiac Wing',
    city: 'Bengaluru',
    state: 'Karnataka',
    mode: 'In-Person',
    languages: ['Kannada', 'English', 'Hindi'],
    rating: 4.9,
  },
  {
    id: 'DOC-MNG-014',
    name: 'Dr. Manjunath Pai',
    specialty: 'General Medicine',
    status: 'On Call',
    avatarUrl: 'https://randomuser.me/api/portraits/men/46.jpg',
    location: 'Mangaluru, Karnataka',
    phone: '+91 99809 66770',
    hospital: 'KMC Attavar OPD',
    city: 'Mangaluru',
    state: 'Karnataka',
    mode: 'Teleconsult',
    languages: ['Kannada', 'Tulu', 'English'],
    rating: 4.7,
  },
  {
    id: 'DOC-SMG-021',
    name: 'Dr. Priya Hegde',
    specialty: 'Obstetrics & Gynaecology',
    status: 'Available',
    avatarUrl: 'https://randomuser.me/api/portraits/women/55.jpg',
    location: 'Shivamogga, Karnataka',
    phone: '+91 94490 33221',
    hospital: 'McGann Women & Child Block',
    city: 'Shivamogga',
    state: 'Karnataka',
    mode: 'In-Person',
    languages: ['Kannada', 'English'],
    rating: 4.8,
  },
  {
    id: 'DOC-MYS-007',
    name: 'Dr. Harish Narayan',
    specialty: 'Paediatrics',
    status: 'Busy',
    avatarUrl: 'https://randomuser.me/api/portraits/men/57.jpg',
    location: 'Mysuru, Karnataka',
    phone: '+91 97390 55660',
    hospital: 'KR Hospital Paediatric Unit',
    city: 'Mysuru',
    state: 'Karnataka',
    mode: 'Teleconsult',
    languages: ['Kannada', 'English', 'Tamil'],
    rating: 4.6,
  },
  {
    id: 'DOC-UDU-033',
    name: 'Dr. Devika Rao',
    specialty: 'Endocrinology',
    status: 'Available',
    avatarUrl: 'https://randomuser.me/api/portraits/women/65.jpg',
    location: 'Udupi, Karnataka',
    phone: '+91 99010 44228',
    hospital: 'Manipal Diabetes Clinic',
    city: 'Udupi',
    state: 'Karnataka',
    mode: 'Teleconsult',
    languages: ['Kannada', 'English', 'Hindi'],
    rating: 4.5,
  },
  {
    id: 'DOC-HBL-018',
    name: 'Dr. Sameer Kulkarni',
    specialty: 'Pulmonology',
    status: 'On Call',
    avatarUrl: 'https://randomuser.me/api/portraits/men/60.jpg',
    location: 'Hubballi, Karnataka',
    phone: '+91 96201 77889',
    hospital: 'KIMS Respiratory Clinic',
    city: 'Hubballi',
    state: 'Karnataka',
    mode: 'In-Person',
    languages: ['Kannada', 'Marathi', 'English'],
    rating: 4.4,
  },
];

const getWindow = () => (typeof window !== 'undefined' ? window : null);

const readRosterFromStorage = (): RosterDoctor[] => {
  const w = getWindow();
  if (!w) return baseRoster;
  const cached = w.localStorage.getItem(ROSTER_STORAGE_KEY);
  if (!cached) {
    w.localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(baseRoster));
    return baseRoster;
  }
  try {
    const parsed = JSON.parse(cached) as RosterDoctor[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return baseRoster;
  } catch {
    return baseRoster;
  }
};

const broadcastRosterChange = () => {
  const w = getWindow();
  if (!w) return;
  w.dispatchEvent(new CustomEvent(ROSTER_EVENT));
};

export const getDoctorRoster = (): RosterDoctor[] => readRosterFromStorage();

export const saveDoctorRoster = (roster: RosterDoctor[]) => {
  const w = getWindow();
  if (!w) return;
  w.localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(roster));
  broadcastRosterChange();
};

export const addDoctorToRoster = (doctor: RosterDoctor) => {
  const roster = getDoctorRoster();
  saveDoctorRoster([...roster, doctor]);
};

export const deleteDoctorFromRoster = (id: string) => {
  const roster = getDoctorRoster().filter((doc) => doc.id !== id);
  saveDoctorRoster(roster);
};

export const getNearbyDoctors = (location: string | null, limit = 4): RosterDoctor[] => {
  const roster = getDoctorRoster();
  if (!location) return roster.slice(0, limit);
  const normalized = location.toLowerCase();
  const primaryMatches = roster.filter((doctor) =>
    doctor.city.toLowerCase().includes(normalized) ||
    doctor.location.toLowerCase().includes(normalized)
  );
  if (primaryMatches.length >= limit) {
    return primaryMatches.slice(0, limit);
  }
  const remaining = roster.filter((doctor) => !primaryMatches.includes(doctor));
  return [...primaryMatches, ...remaining].slice(0, limit);
};

export const subscribeToRoster = (callback: () => void) => {
  const w = getWindow();
  if (!w) return () => void 0;
  const handleCustom = () => callback();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ROSTER_STORAGE_KEY) {
      callback();
    }
  };
  w.addEventListener(ROSTER_EVENT, handleCustom);
  w.addEventListener('storage', handleStorage);
  return () => {
    w.removeEventListener(ROSTER_EVENT, handleCustom);
    w.removeEventListener('storage', handleStorage);
  };
};

export const resetRoster = () => {
  saveDoctorRoster(baseRoster);
};