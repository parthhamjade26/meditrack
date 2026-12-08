import { useState } from 'react';
import { UserProfile } from '@/types';
import { Activity, User, Phone, Stethoscope, Droplet, Calendar, Save, Heart } from 'lucide-react';

export default function Onboarding({
  onSave,
  onSignOut,
}: {
  onSave: (p: UserProfile) => void;
  onSignOut: () => void;
}) {
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    age: '',
    gender: '',
    bloodGroup: '',
    emergencyContact: '',
    primaryDoctorName: '',
    primaryDoctorPhone: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof UserProfile, v: string) => setProfile((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!profile.name.trim()) e.name = 'Required';
    if (!profile.age.trim()) e.age = 'Required';
    if (!profile.emergencyContact.trim()) e.emergencyContact = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (validate()) onSave(profile);
  };

  const inputCls = (k: string) =>
    `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 ${
      errors[k] ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'
    }`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/40 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-500/30 mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800">Welcome to MediTrack</h1>
          <p className="text-slate-500 mt-2">Your personal health companion. Let's set up your profile first.</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 p-6 sm:p-8">
          <div className="space-y-5">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Full Name *</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className={inputCls('name') + ' pl-10'} placeholder="John Doe" value={profile.name} onChange={(e) => set('name', e.target.value)} />
              </div>
              {errors.name && <p className="text-rose-500 text-xs mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Age *</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="number" className={inputCls('age') + ' pl-10'} placeholder="35" value={profile.age} onChange={(e) => set('age', e.target.value)} />
                </div>
                {errors.age && <p className="text-rose-500 text-xs mt-1">{errors.age}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Gender</label>
                <select className={inputCls('gender')} value={profile.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option value="">Select</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Blood Group</label>
              <div className="relative">
                <Droplet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select className={inputCls('bloodGroup') + ' pl-10'} value={profile.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>
                  <option value="">Select</option>
                  <option>A+</option><option>A-</option>
                  <option>B+</option><option>B-</option>
                  <option>AB+</option><option>AB-</option>
                  <option>O+</option><option>O-</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Emergency Contact Phone *</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className={inputCls('emergencyContact') + ' pl-10'} placeholder="+1 555 0123" value={profile.emergencyContact} onChange={(e) => set('emergencyContact', e.target.value)} />
              </div>
              {errors.emergencyContact && <p className="text-rose-500 text-xs mt-1">{errors.emergencyContact}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Primary Doctor Name</label>
                <div className="relative">
                  <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input className={inputCls('primaryDoctorName') + ' pl-10'} placeholder="Dr. Smith" value={profile.primaryDoctorName} onChange={(e) => set('primaryDoctorName', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Primary Doctor Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input className={inputCls('primaryDoctorPhone') + ' pl-10'} placeholder="+1 555 0456" value={profile.primaryDoctorPhone} onChange={(e) => set('primaryDoctorPhone', e.target.value)} />
                </div>
              </div>
            </div>

            <button
              onClick={submit}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-500/30 transition hover:from-teal-600 hover:to-teal-700 active:scale-[0.98]"
            >
              <Save className="w-4 h-4" />
              Get Started
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
          <Activity className="w-3.5 h-3.5" />
          Your data syncs securely to your account
        </div>
        <button onClick={onSignOut} className="mt-3 w-full text-center text-xs text-slate-500 hover:text-slate-700">
          Sign out
        </button>
      </div>
    </div>
  );
}
