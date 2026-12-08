export interface UserProfile {
  name: string;
  age: string;
  gender: string;
  bloodGroup: string;
  emergencyContact: string;
  primaryDoctorName: string;
  primaryDoctorPhone: string;
}

export type VitalType = 'bp' | 'sugar' | 'temp' | 'spo2';

export type HealthStatus = 'normal' | 'warning' | 'critical';

export interface VitalRecord {
  id: string;
  type: VitalType;
  // BP
  systolic?: number;
  diastolic?: number;
  // sugar
  sugar?: number;
  // temp
  temp?: number;
  // spo2
  spo2?: number;
  note?: string;
  timestamp: number;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  timeOfDay: 'day' | 'night';
  frequency: string; // e.g. "Once daily", "Every half-day (12 hours)"
  notes?: string;
  stock?: number; // tablets remaining
  lastStockDate?: string; // YYYY-MM-DD of last automatic stock deduction
  createdAt: number;
}

export interface DoseLog {
  id: string; // medId + date
  medId: string;
  date: string; // YYYY-MM-DD
  taken: boolean;
  takenAt?: number;
}

export interface SymptomEntry {
  id: string;
  symptom: string;
  severity: number; // 1-10
  note?: string;
  timestamp: number;
}

export interface DoctorVisit {
  id: string;
  doctorName: string;
  date: string; // YYYY-MM-DD
  diagnosis: string;
  notes: string;
  followUpDate?: string;
  attachments: Attachment[];
  createdAt: number;
}

export interface OperationRecord {
  id: string;
  procedure: string;
  date: string;
  facility: string;
  surgeon?: string;
  reason?: string;
  notes?: string;
  createdAt: number;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  dataUrl: string;
}

export interface AppData {
  profile: UserProfile;
  vitals: VitalRecord[];
  medications: Medication[];
  doseLogs: DoseLog[];
  symptoms: SymptomEntry[];
  visits: DoctorVisit[];
  operations: OperationRecord[];
}

export const emptyProfile: UserProfile = {
  name: '',
  age: '',
  gender: '',
  bloodGroup: '',
  emergencyContact: '',
  primaryDoctorName: '',
  primaryDoctorPhone: '',
};

export const emptyData: AppData = {
  profile: emptyProfile,
  vitals: [],
  medications: [],
  doseLogs: [],
  symptoms: [],
  visits: [],
  operations: [],
};

export type NavKey =
  | 'dashboard'
  | 'vitals'
  | 'medications'
  | 'symptoms'
  | 'visits'
  | 'operations'
  | 'wellness'
  | 'settings';
