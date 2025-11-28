import React, { useCallback, useMemo, useState } from 'react';
import { MapPin, ShieldCheck, Stethoscope, PhoneCall, RefreshCw, Navigation, Search, Calendar, AlertCircle } from 'lucide-react';
import type { CitizenAccount, CitizenProfile, Profile } from '../types';
import PrognosisPredictor from './PrognosisPredictor';

type Coordinates = { latitude: number; longitude: number };

interface CitizenHomeProps {
  onLogout: () => void;
  profile: Profile;
  citizenAccount: CitizenAccount | null;
  userLocation: string | null;
  userCoords: Coordinates | null;
  requestLocationRefresh: () => void;
  locationStatus: 'idle' | 'locating' | 'error';
  locationError: string | null;
}

interface HospitalFacility {
  id: string;
  name: string;
  city: string;
  address: string;
  level: 'PHC' | 'CHC' | 'District' | 'Tertiary';
  phone: string;
  latitude: number;
  longitude: number;
  services: string[];
  specialties: string[];
  emergencyServices: boolean;
  rating: number;
}

// Disease to specialty mapping for intelligent hospital recommendations
const diseaseSpecialtyMap: Record<string, string[]> = {
  // Cardiac conditions
  'heart attack': ['Cardiology', 'Emergency', 'ICU'],
  'chest pain': ['Cardiology', 'Emergency'],
  'hypertension': ['Cardiology', 'General Medicine'],
  'heart disease': ['Cardiology', 'Cardiac Surgery'],
  
  // Respiratory
  'asthma': ['Pulmonology', 'General Medicine'],
  'pneumonia': ['Pulmonology', 'General Medicine'],
  'tuberculosis': ['Pulmonology', 'TB Clinic'],
  'breathing difficulty': ['Pulmonology', 'Emergency'],
  'covid': ['Pulmonology', 'Infectious Disease'],
  
  // Diabetes & Metabolic
  'diabetes': ['Endocrinology', 'General Medicine', 'Diabetic Care'],
  'thyroid': ['Endocrinology'],
  
  // Gastro
  'stomach pain': ['Gastroenterology', 'General Medicine'],
  'diarrhea': ['Gastroenterology', 'General Medicine'],
  'liver disease': ['Gastroenterology', 'Hepatology'],
  
  // Neurological
  'stroke': ['Neurology', 'Emergency', 'ICU'],
  'headache': ['Neurology', 'General Medicine'],
  'seizure': ['Neurology', 'Emergency'],
  'paralysis': ['Neurology', 'Physiotherapy'],
  
  // Orthopedic
  'fracture': ['Orthopedics', 'Emergency', 'Trauma'],
  'joint pain': ['Orthopedics', 'Rheumatology'],
  'back pain': ['Orthopedics', 'Physiotherapy'],
  'arthritis': ['Rheumatology', 'Orthopedics'],
  
  // Maternal & Child
  'pregnancy': ['Obstetrics', 'Gynecology', 'Maternal Care'],
  'delivery': ['Obstetrics', 'Maternal Care'],
  'pediatric': ['Pediatrics', 'Child Care'],
  'fever in child': ['Pediatrics'],
  
  // Infectious
  'malaria': ['General Medicine', 'Infectious Disease'],
  'dengue': ['General Medicine', 'Infectious Disease'],
  'typhoid': ['General Medicine', 'Infectious Disease'],
  
  // Skin
  'skin infection': ['Dermatology'],
  'rash': ['Dermatology', 'General Medicine'],
  
  // Eyes
  'eye problem': ['Ophthalmology'],
  'vision loss': ['Ophthalmology', 'Emergency'],
  
  // ENT
  'ear pain': ['ENT'],
  'throat infection': ['ENT', 'General Medicine'],
  
  // Emergency
  'snakebite': ['Emergency', 'Toxicology', 'Snakebite Unit'],
  'accident': ['Emergency', 'Trauma', 'Orthopedics'],
  'burns': ['Emergency', 'Burns Unit', 'Plastic Surgery'],
  'poisoning': ['Emergency', 'Toxicology'],
  
  // Mental Health
  'depression': ['Psychiatry', 'Mental Health'],
  'anxiety': ['Psychiatry', 'Mental Health'],
  
  // Kidney
  'kidney disease': ['Nephrology', 'Dialysis'],
  'urinary infection': ['Urology', 'Nephrology'],
  
  // Cancer
  'cancer': ['Oncology', 'Radiation Therapy'],
  'tumor': ['Oncology', 'Surgery'],
};

const defaultCitizenProfile: CitizenProfile = {
  citizenId: 'RC-THI-2045',
  name: 'Village Member',
  age: 34,
  gender: 'Female',
  village: 'Kundadri',
  district: 'Shivamogga',
  phone: '+91 98450 12345',
  emergencyContact: '+91 98450 88888',
  householdId: 'HH-7782',
  insuranceId: 'AB-PMJAY-2314',
  assignedDoctor: 'Dr. Anish Rao',
  assignedWorker: 'Sangeeta (ASHA)',
  lastVisit: '12 Nov 2025',
  nextVisit: '02 Dec 2025',
  chronicConditions: ['Gestational diabetes', 'Anaemia'],
  credentials: {
    channel: 'SMS',
    lastUpdated: '18 Nov 2025, 09:45 AM',
    lastResetBy: 'Field Operator Latha',
  },
};

const hospitalDirectory: HospitalFacility[] = [
  // MANGALORE CITY HOSPITALS (Major hub)
  {
    id: 'HSP-MNG-001',
    name: 'KMC Hospital Mangalore',
    city: 'Mangalore',
    address: 'Attavar, Mangalore',
    level: 'Tertiary',
    phone: '+91 824 244 5858',
    latitude: 12.8701,
    longitude: 74.8430,
    services: ['All departments', 'Research center', 'Trauma'],
    specialties: ['Cardiology', 'Oncology', 'Neurology', 'Nephrology', 'Emergency', 'Orthopedics'],
    emergencyServices: true,
    rating: 4.7,
  },
  {
    id: 'HSP-MNG-002',
    name: 'AJ Hospital Mangalore',
    city: 'Mangalore',
    address: 'Kuntikana, NH 66, Mangalore',
    level: 'Tertiary',
    phone: '+91 824 222 5533',
    latitude: 12.9141,
    longitude: 74.8560,
    services: ['Multi-specialty', 'Cardiac care', 'Neuro center'],
    specialties: ['Cardiology', 'Neurology', 'Gastroenterology', 'Orthopedics', 'Emergency'],
    emergencyServices: true,
    rating: 4.5,
  },
  {
    id: 'HSP-MNG-003',
    name: 'Father Muller Hospital',
    city: 'Mangalore',
    address: 'Kankanady, Mangalore',
    level: 'Tertiary',
    phone: '+91 824 223 8000',
    latitude: 12.8785,
    longitude: 74.8567,
    services: ['Medical college', 'All specialties', 'Research'],
    specialties: ['Oncology', 'Cardiology', 'Nephrology', 'Neurology', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 4.6,
  },
  {
    id: 'HSP-MNG-004',
    name: 'Yenepoya Hospital',
    city: 'Mangalore',
    address: 'Deralakatte, Mangalore',
    level: 'Tertiary',
    phone: '+91 824 220 4668',
    latitude: 12.8892,
    longitude: 74.8897,
    services: ['University hospital', 'Super specialty'],
    specialties: ['Cardiology', 'Oncology', 'Orthopedics', 'Nephrology', 'Emergency', 'Psychiatry'],
    emergencyServices: true,
    rating: 4.4,
  },
  {
    id: 'HSP-MNG-005',
    name: 'Unity Hospital',
    city: 'Mangalore',
    address: 'Bendoorwell, Mangalore',
    level: 'District',
    phone: '+91 824 242 4545',
    latitude: 12.8631,
    longitude: 74.8425,
    services: ['Multi-specialty', 'Maternity', 'Pediatrics'],
    specialties: ['Obstetrics', 'Pediatrics', 'General Medicine', 'Orthopedics', 'Emergency'],
    emergencyServices: true,
    rating: 4.2,
  },
  {
    id: 'HSP-MNG-006',
    name: 'Highland Hospital',
    city: 'Mangalore',
    address: 'Kadri, Mangalore',
    level: 'District',
    phone: '+91 824 221 1788',
    latitude: 12.8820,
    longitude: 74.8510,
    services: ['General medicine', 'Surgery', 'Maternity'],
    specialties: ['General Surgery', 'Obstetrics', 'Orthopedics', 'Emergency'],
    emergencyServices: true,
    rating: 4.1,
  },
  {
    id: 'HSP-MNG-007',
    name: 'Indiana Hospital',
    city: 'Mangalore',
    address: 'Pumpwell Circle, Mangalore',
    level: 'District',
    phone: '+91 824 244 0444',
    latitude: 12.9010,
    longitude: 74.8380,
    services: ['Multi-specialty', 'Dialysis', 'ICU'],
    specialties: ['Nephrology', 'Dialysis', 'Cardiology', 'General Medicine', 'Emergency'],
    emergencyServices: true,
    rating: 4.3,
  },
  {
    id: 'HSP-MNG-008',
    name: 'Tejasvini Hospital',
    city: 'Mangalore',
    address: 'Kadri Road, Mangalore',
    level: 'District',
    phone: '+91 824 243 5200',
    latitude: 12.8790,
    longitude: 74.8480,
    services: ['Orthopedics', 'Trauma', 'Physiotherapy'],
    specialties: ['Orthopedics', 'Trauma', 'Physiotherapy', 'Sports Medicine'],
    emergencyServices: true,
    rating: 4.4,
  },
  {
    id: 'HSP-MNG-009',
    name: 'Government Wenlock Hospital',
    city: 'Mangalore',
    address: 'KS Rao Road, Mangalore',
    level: 'District',
    phone: '+91 824 242 0720',
    latitude: 12.8656,
    longitude: 74.8421,
    services: ['Government hospital', 'Emergency', 'Free treatment'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.9,
  },
  {
    id: 'HSP-MNG-010',
    name: 'Omega Hospital',
    city: 'Mangalore',
    address: 'Falnir Road, Mangalore',
    level: 'CHC',
    phone: '+91 824 249 5678',
    latitude: 12.8610,
    longitude: 74.8350,
    services: ['General care', 'Lab', 'Pharmacy'],
    specialties: ['General Medicine', 'Pediatrics', 'Dermatology'],
    emergencyServices: true,
    rating: 4.0,
  },
  // MANGALORE SUBURBS & NEARBY
  {
    id: 'HSP-MNG-011',
    name: 'KS Hegde Hospital',
    city: 'Deralakatte',
    address: 'Deralakatte, Mangalore',
    level: 'Tertiary',
    phone: '+91 824 220 4471',
    latitude: 12.8915,
    longitude: 74.8980,
    services: ['Medical college', 'All departments'],
    specialties: ['Cardiology', 'Neurology', 'Gastroenterology', 'Oncology', 'Emergency'],
    emergencyServices: true,
    rating: 4.5,
  },
  {
    id: 'HSP-MNG-012',
    name: 'Surathkal PHC',
    city: 'Surathkal',
    address: 'NITK Road, Surathkal',
    level: 'PHC',
    phone: '+91 824 247 1234',
    latitude: 12.9916,
    longitude: 74.7800,
    services: ['Basic care', 'First aid', 'Referral'],
    specialties: ['General Medicine', 'First Aid'],
    emergencyServices: false,
    rating: 3.5,
  },
  {
    id: 'HSP-MNG-013',
    name: 'Mulki CHC',
    city: 'Mulki',
    address: 'Main Road, Mulki',
    level: 'CHC',
    phone: '+91 824 248 5678',
    latitude: 13.0952,
    longitude: 74.7931,
    services: ['24x7 care', 'Lab', 'Maternity'],
    specialties: ['General Medicine', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.8,
  },
  {
    id: 'HSP-MNG-014',
    name: 'Karkala Government Hospital',
    city: 'Karkala',
    address: 'Hospital Road, Karkala',
    level: 'CHC',
    phone: '+91 8258 233 120',
    latitude: 13.2167,
    longitude: 74.9833,
    services: ['Government hospital', 'Emergency', 'Lab'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.7,
  },
  {
    id: 'HSP-MNG-015',
    name: 'Bantwal Taluk Hospital',
    city: 'Bantwal',
    address: 'BC Road, Bantwal',
    level: 'CHC',
    phone: '+91 8255 232 456',
    latitude: 12.8894,
    longitude: 75.0356,
    services: ['Taluk hospital', 'Maternity', 'Emergency'],
    specialties: ['General Medicine', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.8,
  },
  // UDUPI DISTRICT
  {
    id: 'HSP-UDP-001',
    name: 'Manipal Hospital (KMC)',
    city: 'Manipal',
    address: 'Tiger Circle, Manipal',
    level: 'Tertiary',
    phone: '+91 820 292 2402',
    latitude: 13.3520,
    longitude: 74.7860,
    services: ['Super specialty', 'Trauma', 'Cancer center'],
    specialties: ['Cardiology', 'Oncology', 'Neurology', 'Nephrology', 'Cardiac Surgery', 'Trauma', 'ICU'],
    emergencyServices: true,
    rating: 4.8,
  },
  {
    id: 'HSP-UDP-002',
    name: 'TMA Pai Hospital',
    city: 'Udupi',
    address: 'Manipal Road, Udupi',
    level: 'District',
    phone: '+91 820 253 4700',
    latitude: 13.3409,
    longitude: 74.7421,
    services: ['Multi-specialty', 'Dialysis', 'ICU'],
    specialties: ['Nephrology', 'Cardiology', 'Orthopedics', 'Emergency'],
    emergencyServices: true,
    rating: 4.3,
  },
  {
    id: 'HSP-UDP-003',
    name: 'Udupi District Hospital',
    city: 'Udupi',
    address: 'Ajjarkad, Udupi',
    level: 'District',
    phone: '+91 820 252 0233',
    latitude: 13.3389,
    longitude: 74.7500,
    services: ['Government hospital', 'Free care', 'Emergency'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.9,
  },
  {
    id: 'HSP-UDP-004',
    name: 'SDM Hospital Ujire',
    city: 'Ujire',
    address: 'Dharmasthala Road, Ujire',
    level: 'District',
    phone: '+91 8256 236 700',
    latitude: 13.0333,
    longitude: 75.3333,
    services: ['Multi-specialty', 'Ayurveda', 'Modern medicine'],
    specialties: ['Orthopedics', 'General Medicine', 'Ayurveda', 'Emergency'],
    emergencyServices: true,
    rating: 4.2,
  },
  {
    id: 'HSP-UDP-005',
    name: 'Kundapur Taluk Hospital',
    city: 'Kundapur',
    address: 'NH 66, Kundapur',
    level: 'CHC',
    phone: '+91 8254 231 456',
    latitude: 13.6300,
    longitude: 74.6900,
    services: ['Taluk hospital', 'Emergency', 'Maternity'],
    specialties: ['General Medicine', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.7,
  },
  // PUTTUR & SULLIA (Nearby towns)
  {
    id: 'HSP-PUT-001',
    name: 'Puttur Government Hospital',
    city: 'Puttur',
    address: 'Main Road, Puttur',
    level: 'CHC',
    phone: '+91 8251 230 123',
    latitude: 12.7650,
    longitude: 75.2050,
    services: ['Government hospital', 'Emergency', 'Lab'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.8,
  },
  {
    id: 'HSP-PUT-002',
    name: 'KVG Medical College Hospital',
    city: 'Sullia',
    address: 'Sullia Town',
    level: 'District',
    phone: '+91 8257 231 500',
    latitude: 12.5633,
    longitude: 75.3883,
    services: ['Medical college', 'All departments'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Pediatrics', 'Emergency'],
    emergencyServices: true,
    rating: 4.1,
  },
  // KASARAGOD (Kerala border - nearby)
  {
    id: 'HSP-KSD-001',
    name: 'Kasaragod District Hospital',
    city: 'Kasaragod',
    address: 'Vidyanagar, Kasaragod',
    level: 'District',
    phone: '+91 4994 230 231',
    latitude: 12.5033,
    longitude: 75.0000,
    services: ['District hospital', 'Emergency', 'ICU'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Emergency', 'ICU'],
    emergencyServices: true,
    rating: 4.0,
  },
  {
    id: 'HSP-KSD-002',
    name: 'IQRAA Hospital',
    city: 'Kasaragod',
    address: 'Thalangara, Kasaragod',
    level: 'District',
    phone: '+91 4994 256 789',
    latitude: 12.4890,
    longitude: 74.9890,
    services: ['Multi-specialty', 'Cardiac care'],
    specialties: ['Cardiology', 'Nephrology', 'Orthopedics', 'Emergency'],
    emergencyServices: true,
    rating: 4.2,
  },
  // NEARBY PHCs
  {
    id: 'HSP-MNG-016',
    name: 'Ullal PHC',
    city: 'Ullal',
    address: 'Ullal Beach Road',
    level: 'PHC',
    phone: '+91 824 246 7890',
    latitude: 12.8030,
    longitude: 74.8530,
    services: ['Primary care', 'Vaccination', 'Maternal care'],
    specialties: ['General Medicine', 'Pediatrics', 'First Aid'],
    emergencyServices: false,
    rating: 3.5,
  },
  {
    id: 'HSP-MNG-017',
    name: 'Moodbidri CHC',
    city: 'Moodbidri',
    address: 'Main Road, Moodbidri',
    level: 'CHC',
    phone: '+91 8258 236 789',
    latitude: 13.0686,
    longitude: 74.9950,
    services: ['24x7 care', 'Lab', 'Pharmacy'],
    specialties: ['General Medicine', 'Obstetrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.9,
  },
  {
    id: 'HSP-MNG-018',
    name: 'Mangalore City Corporation Dispensary',
    city: 'Mangalore',
    address: 'State Bank, Mangalore',
    level: 'PHC',
    phone: '+91 824 242 1234',
    latitude: 12.8675,
    longitude: 74.8420,
    services: ['Free clinic', 'Basic care'],
    specialties: ['General Medicine', 'First Aid'],
    emergencyServices: false,
    rating: 3.6,
  },
  {
    id: 'HSP-MNG-019',
    name: 'Vittal PHC',
    city: 'Vittal',
    address: 'Vittal Town',
    level: 'PHC',
    phone: '+91 8255 238 456',
    latitude: 12.7694,
    longitude: 75.1150,
    services: ['Rural health', 'Immunization'],
    specialties: ['General Medicine', 'Pediatrics'],
    emergencyServices: false,
    rating: 3.4,
  },
  {
    id: 'HSP-MNG-020',
    name: 'Belthangady Taluk Hospital',
    city: 'Belthangady',
    address: 'Main Road, Belthangady',
    level: 'CHC',
    phone: '+91 8256 232 567',
    latitude: 13.0089,
    longitude: 75.2753,
    services: ['Taluk hospital', 'Emergency', 'Lab'],
    specialties: ['General Medicine', 'Surgery', 'Obstetrics', 'Emergency'],
    emergencyServices: true,
    rating: 3.8,
  },
  // ADDITIONAL SPECIALTY CENTERS
  {
    id: 'HSP-MNG-021',
    name: 'Mangalore Eye Hospital',
    city: 'Mangalore',
    address: 'Hampankatta, Mangalore',
    level: 'CHC',
    phone: '+91 824 242 5656',
    latitude: 12.8665,
    longitude: 74.8430,
    services: ['Eye care', 'Cataract surgery', 'Retina'],
    specialties: ['Ophthalmology', 'Eye Surgery'],
    emergencyServices: false,
    rating: 4.5,
  },
  {
    id: 'HSP-MNG-022',
    name: 'Srinivas Heart Center',
    city: 'Mangalore',
    address: 'Mukka, Mangalore',
    level: 'District',
    phone: '+91 824 227 4000',
    latitude: 12.9200,
    longitude: 74.8100,
    services: ['Cardiac care', 'Angioplasty', 'Bypass surgery'],
    specialties: ['Cardiology', 'Cardiac Surgery', 'Emergency'],
    emergencyServices: true,
    rating: 4.6,
  },
  {
    id: 'HSP-MNG-023',
    name: 'Mangalore Kidney Center',
    city: 'Mangalore',
    address: 'Bejai, Mangalore',
    level: 'CHC',
    phone: '+91 824 241 8899',
    latitude: 12.8580,
    longitude: 74.8350,
    services: ['Dialysis', 'Kidney care', 'Transplant'],
    specialties: ['Nephrology', 'Dialysis', 'Urology'],
    emergencyServices: true,
    rating: 4.3,
  },
  {
    id: 'HSP-MNG-024',
    name: 'Motherhood Hospital',
    city: 'Mangalore',
    address: 'Valencia, Mangalore',
    level: 'District',
    phone: '+91 824 429 5555',
    latitude: 12.8850,
    longitude: 74.8650,
    services: ['Maternity', 'IVF', 'Neonatal ICU'],
    specialties: ['Obstetrics', 'Gynecology', 'Pediatrics', 'Fertility'],
    emergencyServices: true,
    rating: 4.4,
  },
  {
    id: 'HSP-MNG-025',
    name: 'Rainbow Childrens Hospital',
    city: 'Mangalore',
    address: 'Kodialbail, Mangalore',
    level: 'District',
    phone: '+91 824 429 0000',
    latitude: 12.8720,
    longitude: 74.8470,
    services: ['Pediatric specialty', 'NICU', 'PICU'],
    specialties: ['Pediatrics', 'Neonatology', 'Pediatric Surgery', 'Emergency'],
    emergencyServices: true,
    rating: 4.5,
  },
];

const cityCoordinates: Record<string, Coordinates> = {
  Mangalore: { latitude: 12.87, longitude: 74.84 },
  Udupi: { latitude: 13.34, longitude: 74.75 },
  Manipal: { latitude: 13.35, longitude: 74.79 },
  Kasaragod: { latitude: 12.50, longitude: 75.00 },
  Puttur: { latitude: 12.76, longitude: 75.20 },
  Sullia: { latitude: 12.56, longitude: 75.39 },
  Bantwal: { latitude: 12.89, longitude: 75.04 },
  Moodbidri: { latitude: 13.07, longitude: 75.00 },
  Karkala: { latitude: 13.22, longitude: 74.98 },
  Kundapur: { latitude: 13.63, longitude: 74.69 },
  Ujire: { latitude: 13.03, longitude: 75.33 },
  Belthangady: { latitude: 13.01, longitude: 75.28 },
  Thirthahalli: { latitude: 13.69, longitude: 75.25 },
  Shivamogga: { latitude: 13.93, longitude: 75.57 },
  Kundadri: { latitude: 13.68, longitude: 75.26 },
  Agumbe: { latitude: 13.50, longitude: 75.08 },
  Sringeri: { latitude: 13.42, longitude: 75.25 },
  Surathkal: { latitude: 12.99, longitude: 74.78 },
  Mulki: { latitude: 13.10, longitude: 74.79 },
  Ullal: { latitude: 12.80, longitude: 74.85 },
  Deralakatte: { latitude: 12.89, longitude: 74.90 },
  Vittal: { latitude: 12.77, longitude: 75.12 },
};

const toRadians = (deg: number) => (deg * Math.PI) / 180;
const calculateDistanceKm = (from: Coordinates, to: Coordinates) => {
  const earthRadius = 6371;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(fromLat) * Math.cos(toLat);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadius * c * 10) / 10;
};

const deriveCityToken = (label?: string | null) => label?.split(',')[0]?.trim();

const CitizenHome: React.FC<CitizenHomeProps> = ({
  onLogout,
  profile,
  citizenAccount,
  userLocation,
  userCoords,
  requestLocationRefresh,
  locationStatus,
  locationError,
}) => {
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [diseaseFilter, setDiseaseFilter] = useState('');
  const [predictedCondition, setPredictedCondition] = useState<string | null>(null);
  const [showBookingModal, setShowBookingModal] = useState<string | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  // Get specialties needed for a disease
  const getSpecialtiesForDisease = useCallback((disease: string): string[] => {
    const diseaseLower = disease.toLowerCase();
    for (const [key, specialties] of Object.entries(diseaseSpecialtyMap)) {
      if (diseaseLower.includes(key) || key.includes(diseaseLower)) {
        return specialties;
      }
    }
    return ['General Medicine', 'Emergency'];
  }, []);

  const handlePredictionComplete = useCallback((condition: string) => {
    setPredictedCondition(condition);
    // Auto-set disease filter based on prediction
    setDiseaseFilter(condition);
  }, []);

  const handleBookAppointment = useCallback((hospitalId: string) => {
    setShowBookingModal(hospitalId);
    setBookingDate('');
    setBookingTime('');
  }, []);

  const confirmBooking = useCallback((hospital: HospitalFacility & { distance: number | null }) => {
    // In a real app, this would call an API
    setBookingSuccess(`Appointment booked at ${hospital.name} for ${bookingDate} at ${bookingTime}`);
    setShowBookingModal(null);
    setTimeout(() => setBookingSuccess(null), 5000);
  }, [bookingDate, bookingTime]);

  const dashboardProfile = useMemo<CitizenProfile>(() => {
    const base = defaultCitizenProfile;
    const locationVillage = deriveCityToken(userLocation);
    const locationDistrict = userLocation?.split(',')[1]?.trim();
    return {
      ...base,
      citizenId: citizenAccount?.id || base.citizenId,
      name: profile.name || citizenAccount?.name || base.name,
      phone: profile.phone || citizenAccount?.phone || base.phone,
      emergencyContact: citizenAccount?.phone || base.emergencyContact,
      village: citizenAccount?.village || locationVillage || base.village,
      district: citizenAccount?.district || locationDistrict || base.district,
      householdId: citizenAccount?.householdId || base.householdId,
      insuranceId: citizenAccount?.insuranceId || base.insuranceId,
      assignedDoctor: citizenAccount?.assignedDoctor || base.assignedDoctor,
      assignedWorker: citizenAccount?.assignedWorker || base.assignedWorker,
      nextVisit: citizenAccount?.nextVisit || base.nextVisit,
      lastVisit: citizenAccount?.vitals?.lastSynced || base.lastVisit,
    };
  }, [citizenAccount, profile, userLocation]);

  const filteredHospitals = useMemo(() => {
    const manualCity = deriveCityToken(userLocation) || dashboardProfile.village;
    const origin = userCoords || (manualCity && cityCoordinates[manualCity]) || null;
    
    // Get required specialties based on disease filter
    const requiredSpecialties = diseaseFilter.trim() 
      ? getSpecialtiesForDisease(diseaseFilter)
      : [];
    
    const hospitalsWithDistance = hospitalDirectory.map((facility) => {
      const target = { latitude: facility.latitude, longitude: facility.longitude };
      const distance = origin ? calculateDistanceKm(origin, target) : null;
      
      // Calculate specialty match score (0-100)
      let specialtyScore = 0;
      if (requiredSpecialties.length > 0) {
        const matchingSpecialties = requiredSpecialties.filter(spec => 
          facility.specialties.some(fs => fs.toLowerCase().includes(spec.toLowerCase()))
        );
        specialtyScore = Math.round((matchingSpecialties.length / requiredSpecialties.length) * 100);
      }
      
      return { ...facility, distance, specialtyScore, matchedSpecialties: requiredSpecialties };
    });
    
    // Apply text search filter
    let filtered = hospitalsWithDistance;
    if (hospitalSearch.trim()) {
      const searchLower = hospitalSearch.toLowerCase();
      filtered = hospitalsWithDistance.filter((h) =>
        h.name.toLowerCase().includes(searchLower) ||
        h.city.toLowerCase().includes(searchLower) ||
        h.services.some((s) => s.toLowerCase().includes(searchLower)) ||
        h.specialties.some((s) => s.toLowerCase().includes(searchLower))
      );
    }
    
    // Sort by: distance FIRST, then specialty match, then rating
    return filtered.sort((a, b) => {
      // ALWAYS sort by distance first - nearest hospitals come first
      if (a.distance !== null && b.distance !== null) {
        // If distances are significantly different (more than 5km), sort by distance
        if (Math.abs(a.distance - b.distance) > 5) {
          return a.distance - b.distance;
        }
        // For similar distances, consider specialty match if disease filter is active
        if (diseaseFilter.trim() && a.specialtyScore !== b.specialtyScore) {
          return b.specialtyScore - a.specialtyScore;
        }
        // Then by exact distance
        if (a.distance !== b.distance) {
          return a.distance - b.distance;
        }
      }
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      // Then by rating
      return b.rating - a.rating;
    }).slice(0, 10); // Show top 10 hospitals
  }, [userLocation, userCoords, hospitalSearch, dashboardProfile.village, diseaseFilter, getSpecialtiesForDisease]);

  const vitalsStatus = useMemo(() => ({
    sugar: citizenAccount?.vitals?.glucose || 'Not recorded',
    pressure: citizenAccount?.vitals?.bloodPressure || 'Not recorded',
    pulse: citizenAccount?.vitals?.pulse || 'Not recorded',
  }), [citizenAccount]);

  const locationBadgeLabel = userLocation || `${dashboardProfile.village}, ${dashboardProfile.district}`;
  const locationStateMessage = locationStatus === 'locating' ? 'Fetching live GPS…' : locationError;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="relative px-6 lg:px-12 py-10 border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-sky-600/20 via-purple-600/20 to-pink-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-[0.5em] text-white/60">Village Health Account</p>
            <h1 className="mt-2 text-4xl lg:text-5xl font-bold">Namaste, {dashboardProfile.name}</h1>
            <p className="mt-3 text-white/70 max-w-2xl">Track your care plan, upcoming visits, and medicines without traveling to town. Your data stays synced with the district hospital.</p>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1"><ShieldCheck className="h-4 w-4 text-emerald-300" /> ID {dashboardProfile.citizenId}</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1"><MapPin className="h-4 w-4 text-sky-300" /> {dashboardProfile.village}, {dashboardProfile.district}</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1"><Stethoscope className="h-4 w-4 text-pink-300" /> {dashboardProfile.assignedDoctor}</span>
            </div>
            <div className="mt-4 inline-flex flex-wrap items-center gap-3 text-xs text-white/80">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1">
                <Navigation className="h-3.5 w-3.5" /> {locationBadgeLabel}
              </span>
              <button onClick={requestLocationRefresh} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-white/70 hover:bg-white/10">
                <RefreshCw className={`h-3.5 w-3.5 ${locationStatus === 'locating' ? 'animate-spin' : ''}`} /> Refresh GPS
              </button>
              {locationStateMessage && <span className="text-amber-200">{locationStateMessage}</span>}
            </div>
          </div>
          <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-5 border border-white/10 w-full max-w-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm uppercase tracking-[0.4em] text-white/60">Next Visit</p>
              <span className="text-xs text-white/50">Household {dashboardProfile.householdId}</span>
            </div>
            <p className="text-3xl font-bold mt-2">{dashboardProfile.nextVisit}</p>
            <p className="text-white/60">Assigned ASHA: {dashboardProfile.assignedWorker}</p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 rounded-2xl bg-white/5">
                <p className="text-white/50">Glucose</p>
                <p className="text-base font-semibold">{vitalsStatus.sugar}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5">
                <p className="text-white/50">BP</p>
                <p className="text-base font-semibold">{vitalsStatus.pressure}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/5">
                <p className="text-white/50">Pulse</p>
                <p className="text-base font-semibold">{vitalsStatus.pulse}</p>
              </div>
            </div>
            <button onClick={onLogout} className="mt-4 w-full rounded-2xl border border-white/20 py-2 text-sm font-semibold text-white/80 hover:bg-white/10 transition">Sign out</button>
          </div>
        </div>
      </header>

      <main className="px-6 lg:px-12 py-10 space-y-10">
        {/* Success message for booking */}
        {bookingSuccess && (
          <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-6 py-4 rounded-2xl shadow-lg flex items-center gap-3 animate-pulse">
            <Calendar className="h-5 w-5" />
            {bookingSuccess}
          </div>
        )}

        <section className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
          <article className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-2xl p-0">
            <PrognosisPredictor onPredictionComplete={handlePredictionComplete} />
          </article>
          <article className="rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/10 to-cyan-500/5 backdrop-blur-xl p-6 flex flex-col gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-emerald-200">Symptom journal</p>
              <h2 className="text-2xl font-bold">Log symptoms before anything else</h2>
            </div>
            <p className="text-sm text-white/80">
              Start every session by running the AI prognosis. It triages your current complaints and shares the likely condition plus next steps for ASHA workers.
            </p>
            <ol className="space-y-3 text-sm text-white/80 list-decimal list-inside">
              <li>Describe today&apos;s symptoms and vitals, then hit Predict.</li>
              <li>Review the suggested condition and note instructions in your diary.</li>
              <li>Share the summary with your assigned doctor or ASHA when they call.</li>
            </ol>
            <div className="rounded-2xl border border-white/20 bg-black/20 p-4 text-xs text-white/70">
              Last vitals synced: {dashboardProfile.lastVisit}. If the prediction looks alarming, tap Support below to escalate immediately.
            </div>
          </article>
        </section>

        {/* Always visible hospital section */}
        <section className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6">
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-white/60">Nearby Facilities</p>
                <h2 className="text-2xl font-bold">Hospitals & Clinics Near You</h2>
                <div className="flex items-center gap-2 mt-1 text-sm text-white/60">
                  <MapPin className="h-4 w-4" />
                  <span>{locationBadgeLabel}</span>
                  <button 
                    onClick={requestLocationRefresh}
                    className="text-sky-400 hover:text-sky-300 ml-2 flex items-center gap-1"
                  >
                    <RefreshCw className={`h-3 w-3 ${locationStatus === 'locating' ? 'animate-spin' : ''}`} />
                    Update GPS
                  </button>
                </div>
                {predictedCondition && (
                  <p className="text-sm text-emerald-300 mt-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Showing hospitals best suited for: <span className="font-semibold">{predictedCondition}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Search and filter row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                <input
                  type="text"
                  value={hospitalSearch}
                  onChange={(e) => setHospitalSearch(e.target.value)}
                  placeholder="Search by hospital name, city, or service..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                />
              </div>
              <div className="relative flex-1">
                <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                <input
                  type="text"
                  value={diseaseFilter}
                  onChange={(e) => setDiseaseFilter(e.target.value)}
                  placeholder="Enter disease/condition (e.g., diabetes, fracture, heart)..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
              {(diseaseFilter || hospitalSearch) && (
                <button
                  onClick={() => { setDiseaseFilter(''); setHospitalSearch(''); }}
                  className="px-4 py-3 rounded-2xl bg-red-500/20 text-red-300 hover:bg-red-500/30 transition"
                >
                  Clear Filters
                </button>
              )}
            </div>

            {diseaseFilter && (
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-white/50">Recommended specialties:</span>
                {getSpecialtiesForDisease(diseaseFilter).map((spec) => (
                  <span key={spec} className="px-2 py-1 text-xs rounded-full bg-emerald-500/20 text-emerald-300">
                    {spec}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Hospital cards grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHospitals.map((facility) => (
              <div key={facility.id} className="rounded-2xl border border-white/10 bg-black/20 p-4 hover:bg-black/30 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-lg font-semibold">{facility.name}</p>
                      {facility.emergencyServices && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-red-500/20 text-red-300">24/7</span>
                      )}
                    </div>
                    <p className="text-sm text-white/60">{facility.address}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-yellow-400 text-sm">★ {facility.rating}</span>
                      <span className="text-white/40">•</span>
                      <span className="text-white/60 text-sm">{facility.city}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      facility.level === 'Tertiary' ? 'bg-purple-500/20 text-purple-200' :
                      facility.level === 'District' ? 'bg-sky-500/20 text-sky-200' :
                      facility.level === 'CHC' ? 'bg-amber-500/20 text-amber-200' :
                      'bg-emerald-500/20 text-emerald-200'
                    }`}>{facility.level}</span>
                    <p className="text-xl font-bold text-emerald-300 mt-1">
                      {facility.distance !== null ? `${facility.distance} km` : '—'}
                    </p>
                    {facility.specialtyScore > 0 && (
                      <p className="text-xs text-emerald-400">{facility.specialtyScore}% match</p>
                    )}
                  </div>
                </div>

                {/* Specialties */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {facility.specialties.slice(0, 4).map((spec) => (
                    <span 
                      key={spec} 
                      className={`px-2 py-0.5 text-xs rounded-full border ${
                        diseaseFilter && getSpecialtiesForDisease(diseaseFilter).some(s => 
                          spec.toLowerCase().includes(s.toLowerCase())
                        )
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/10 text-white/60'
                      }`}
                    >
                      {spec}
                    </span>
                  ))}
                  {facility.specialties.length > 4 && (
                    <span className="px-2 py-0.5 text-xs text-white/40">+{facility.specialties.length - 4} more</span>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a 
                    href={`tel:${facility.phone}`} 
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 text-white font-semibold px-4 py-2 hover:bg-emerald-600 transition text-sm"
                  >
                    <PhoneCall className="h-4 w-4" /> Call
                  </a>
                  <button
                    onClick={() => handleBookAppointment(facility.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 text-white font-semibold px-4 py-2 hover:bg-sky-600 transition text-sm"
                  >
                    <Calendar className="h-4 w-4" /> Book
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${facility.latitude},${facility.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 text-white font-semibold px-4 py-2 hover:bg-white/10 transition text-sm"
                  >
                    <Navigation className="h-4 w-4" /> Directions
                  </a>
                </div>

                {/* Booking Modal */}
                {showBookingModal === facility.id && (
                  <div className="mt-4 p-4 rounded-xl bg-sky-900/50 border border-sky-400/30">
                    <h4 className="font-semibold mb-3">Book Appointment at {facility.name}</h4>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="text-xs text-white/60">Date</label>
                        <input
                          type="date"
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full mt-1 px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-white/60">Time</label>
                        <select
                          value={bookingTime}
                          onChange={(e) => setBookingTime(e.target.value)}
                          className="w-full mt-1 px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white"
                        >
                          <option value="">Select time</option>
                          <option value="09:00 AM">09:00 AM</option>
                          <option value="10:00 AM">10:00 AM</option>
                          <option value="11:00 AM">11:00 AM</option>
                          <option value="12:00 PM">12:00 PM</option>
                          <option value="02:00 PM">02:00 PM</option>
                          <option value="03:00 PM">03:00 PM</option>
                          <option value="04:00 PM">04:00 PM</option>
                          <option value="05:00 PM">05:00 PM</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => confirmBooking(facility)}
                        disabled={!bookingDate || !bookingTime}
                        className="flex-1 py-2 rounded-lg bg-emerald-500 text-white font-semibold hover:bg-emerald-600 disabled:bg-gray-500 disabled:cursor-not-allowed transition"
                      >
                        Confirm Booking
                      </button>
                      <button
                        onClick={() => setShowBookingModal(null)}
                        className="px-4 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredHospitals.length === 0 && (
            <div className="text-center py-12 text-white/50">
              <Stethoscope className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No hospitals found matching your criteria</p>
              <p className="text-sm mt-2">Try adjusting your search or disease filter</p>
            </div>
          )}

          <p className="text-xs text-white/40 text-center mt-6">
            Showing top {filteredHospitals.length} hospitals sorted by specialty match and distance from your location
          </p>
        </section>
      </main>
    </div>
  );
};

export default CitizenHome;
