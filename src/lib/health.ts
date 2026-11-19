import { HealthStatus, VitalRecord } from '@/types';

export interface VitalResult {
  status: HealthStatus;
  label: string;
  detail: string;
  color: string; // tailwind text color
  bg: string; // tailwind bg
  border: string;
  dot: string;
}

export const statusStyles: Record<
  HealthStatus,
  { text: string; bg: string; border: string; dot: string; label: string }
> = {
  normal: {
    text: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    label: 'Normal',
  },
  warning: {
    text: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    label: 'Warning',
  },
  critical: {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    label: 'Critical',
  },
};

export function getVitalStatus(v: VitalRecord): VitalResult {
  let status: HealthStatus = 'normal';
  let detail = '';

  if (v.type === 'bp' && v.systolic && v.diastolic) {
    const s = v.systolic;
    const d = v.diastolic;
    if (s > 140 || d > 90) {
      status = 'critical';
      detail = 'High BP (Stage 2)';
    } else if (s >= 130 || d >= 80) {
      status = 'warning';
      detail = 'Elevated BP';
    } else {
      status = 'normal';
      detail = 'Healthy range';
    }
  } else if (v.type === 'sugar' && v.sugar != null) {
    const s = v.sugar;
    if (s < 70) {
      status = 'critical';
      detail = 'Low blood sugar';
    } else if (s > 200) {
      status = 'critical';
      detail = 'Very high sugar';
    } else if (s > 140) {
      status = 'warning';
      detail = 'Elevated sugar';
    } else {
      status = 'normal';
      detail = 'Normal range';
    }
  } else if (v.type === 'temp' && v.temp != null) {
    const t = v.temp;
    if (t >= 103) {
      status = 'critical';
      detail = 'High fever';
    } else if (t >= 100.4) {
      status = 'warning';
      detail = 'Mild fever';
    } else if (t < 95) {
      status = 'critical';
      detail = 'Hypothermia';
    } else {
      status = 'normal';
      detail = 'Normal temp';
    }
  } else if (v.type === 'spo2' && v.spo2 != null) {
    const s = v.spo2;
    if (s < 90) {
      status = 'critical';
      detail = 'Low oxygen';
    } else if (s < 95) {
      status = 'warning';
      detail = 'Borderline oxygen';
    } else {
      status = 'normal';
      detail = 'Healthy oxygen';
    }
  }

  const st = statusStyles[status];
  return {
    status,
    label: st.label,
    detail,
    color: st.text,
    bg: st.bg,
    border: st.border,
    dot: st.dot,
  };
}

export function getOverallStatus(vitals: VitalRecord[]): HealthStatus {
  if (vitals.length === 0) return 'normal';
  const latest = getLatestVitals(vitals);
  let worst: HealthStatus = 'normal';
  for (const v of latest) {
    const r = getVitalStatus(v);
    if (r.status === 'critical') return 'critical';
    if (r.status === 'warning') worst = 'warning';
  }
  return worst;
}

export function getLatestVitals(vitals: VitalRecord[]): VitalRecord[] {
  const latestByType: Record<string, VitalRecord> = {};
  for (const v of vitals) {
    const existing = latestByType[v.type];
    if (!existing || v.timestamp > existing.timestamp) {
      latestByType[v.type] = v;
    }
  }
  return Object.values(latestByType);
}

export function formatVitalValue(v: VitalRecord): string {
  if (v.type === 'bp') return `${v.systolic}/${v.diastolic}`;
  if (v.type === 'sugar') return `${v.sugar} mg/dL`;
  if (v.type === 'temp') return `${v.temp?.toFixed(1)}°F`;
  if (v.type === 'spo2') return `${v.spo2}%`;
  return '';
}

export function vitalTypeLabel(type: string): string {
  switch (type) {
    case 'bp':
      return 'Blood Pressure';
    case 'sugar':
      return 'Blood Sugar';
    case 'temp':
      return 'Body Temp';
    case 'spo2':
      return 'Oxygen (SpO2)';
    default:
      return type;
  }
}

export function vitalUnit(type: string): string {
  switch (type) {
    case 'bp':
      return 'mmHg';
    case 'sugar':
      return 'mg/dL';
    case 'temp':
      return '°F';
    case 'spo2':
      return '%';
    default:
      return '';
  }
}
