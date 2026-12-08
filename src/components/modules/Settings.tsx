import { useState } from 'react';
import { AppData, emptyData, UserProfile } from '@/types';
import { buildReportHTML, exportReport } from '@/lib/report';
import { User, Phone, Stethoscope, Droplet, Calendar, Save, FileDown, AlertTriangle, MessageSquare, Trash2, Download, DatabaseBackup, Upload, Bell, Moon, Sun } from 'lucide-react';

export default function Settings({
  data,
  setData,
  onReset,
  userEmail,
  onSignOut,
  pushReminders,
  darkMode,
  onToggleDarkMode,
}: {
  data: AppData;
  setData: (updater: (prev: AppData) => AppData) => void;
  onReset: () => void;
  userEmail: string;
  onSignOut: () => void;
  pushReminders: { enabled: boolean; busy: boolean; error: string; enable: () => Promise<void> };
  darkMode: boolean;
  onToggleDarkMode: () => void;
}) {
  const [profile, setProfile] = useState<UserProfile>(data.profile);
  const [saved, setSaved] = useState(false);

  const set = (k: keyof UserProfile, v: string) => {
    setProfile((p) => ({ ...p, [k]: v }));
    setSaved(false);
  };

  const saveProfile = () => {
    setData((prev) => ({ ...prev, profile }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const exportPDF = () => {
    const html = buildReportHTML({
      name: profile.name || 'User',
      vitals: data.vitals,
      medications: data.medications,
      symptoms: data.symptoms,
      visits: data.visits,
    });
    exportReport(html);
  };

  const exportData = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meditrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (parsed && parsed.profile) {
          const importedData: AppData = {
            ...emptyData,
            ...parsed,
            profile: { ...emptyData.profile, ...parsed.profile },
            operations: Array.isArray(parsed.operations) ? parsed.operations : [],
          };
          setData(() => importedData);
          setProfile(importedData.profile);
          alert('Data imported successfully!');
        } else {
          alert('Invalid backup file.');
        }
      } catch {
        alert('Could not read this file. Make sure it is a valid MediTrack backup.');
      }
    };
    reader.readAsText(file);
  };

  const sendSOS = () => {
    const msg = `EMERGENCY: ${profile.name} needs help. This is an automated SOS from MediTrack.`;
    const smsUrl = `sms:${profile.emergencyContact}?body=${encodeURIComponent(msg)}`;
    window.open(smsUrl, '_blank');
  };

  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your profile, export reports, and emergency options.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            {darkMode ? <Moon className="w-4 h-4 text-teal-600" /> : <Sun className="w-4 h-4 text-teal-600" />}
            Dark mode
          </h2>
          <p className="text-sm text-slate-500 mt-1">Use a darker appearance. Your choice is saved on this device.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={darkMode}
          aria-label="Dark mode"
          onClick={onToggleDarkMode}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${darkMode ? 'bg-teal-500' : 'bg-slate-200'}`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-700">Cloud account</h2>
          <p className="text-sm text-slate-500 mt-1">{userEmail} · Health data syncs to your secured account.</p>
        </div>
        <button onClick={onSignOut} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition">
          Sign out
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
          <Bell className="w-4 h-4 text-teal-600" /> Nightly pill reminder
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          Get “Did you take your pills?” at 11 PM in your local time zone, whether or not you marked a dose as taken.
          Browser permission enables reminders while the app is open. Delivery while it is closed needs the Supabase push setup.
        </p>
        <button
          onClick={() => void pushReminders.enable()}
          disabled={pushReminders.enabled || pushReminders.busy}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 disabled:opacity-60 transition"
        >
          <Bell className="w-4 h-4" />
          {pushReminders.busy ? 'Enabling…' : pushReminders.enabled ? 'Push reminders enabled' : 'Enable push reminders'}
        </button>
        {pushReminders.error && <p role="alert" className="mt-3 text-sm text-rose-600">{pushReminders.error}</p>}
      </div>

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-teal-600" /> Profile Information
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input className={inputCls + ' pl-10'} value={profile.name} onChange={(e) => set('name', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Age</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="number" className={inputCls + ' pl-10'} value={profile.age} onChange={(e) => set('age', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Gender</label>
              <select className={inputCls} value={profile.gender} onChange={(e) => set('gender', e.target.value)}>
                <option value="">Select</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Blood Group</label>
            <div className="relative">
              <Droplet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select className={inputCls + ' pl-10'} value={profile.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>
                <option value="">Select</option>
                <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
                <option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Emergency Contact</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input className={inputCls + ' pl-10'} placeholder="+1 555 0123" value={profile.emergencyContact} onChange={(e) => set('emergencyContact', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Primary Doctor Name</label>
              <div className="relative">
                <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className={inputCls + ' pl-10'} value={profile.primaryDoctorName} onChange={(e) => set('primaryDoctorName', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Primary Doctor Phone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className={inputCls + ' pl-10'} value={profile.primaryDoctorPhone} onChange={(e) => set('primaryDoctorPhone', e.target.value)} />
              </div>
            </div>
          </div>
          <button onClick={saveProfile} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95">
            <Save className="w-4 h-4" /> {saved ? 'Saved!' : 'Save Profile'}
          </button>
        </div>
      </div>

      {/* PDF Export */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
          <FileDown className="w-4 h-4 text-teal-600" /> Export Health Report
        </h2>
        <p className="text-sm text-slate-500 mb-4">Generate a printable PDF summary of your vitals, medications, symptoms, and doctor visits.</p>
        <button onClick={exportPDF} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900 transition active:scale-95">
          <Download className="w-4 h-4" /> Generate & Print PDF
        </button>
      </div>

      {/* Data Backup / Restore */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
          <DatabaseBackup className="w-4 h-4 text-teal-600" /> Backup & Restore
        </h2>
        <p className="text-sm text-slate-500 mb-4">Download all your health data as a file to your device, or restore from a previous backup.</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={exportData} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95">
            <Download className="w-4 h-4" /> Download Data File
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition active:scale-95 cursor-pointer">
            <Upload className="w-4 h-4" /> Restore from File
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ''; }}
            />
          </label>
        </div>
      </div>

      {/* Emergency SOS */}
      <div className="bg-gradient-to-br from-rose-50 to-rose-50/40 border border-rose-200 rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-rose-700 mb-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Emergency SOS
        </h2>
        <p className="text-sm text-rose-600/80 mb-4">One-click call or SMS to your emergency contact ({profile.emergencyContact || 'not set'}).</p>
        <div className="flex flex-wrap gap-3">
          <a href={`tel:${profile.emergencyContact}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 transition active:scale-95">
            <Phone className="w-4 h-4" /> Call Emergency
          </a>
          <button onClick={sendSOS} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-600 text-sm font-semibold hover:bg-rose-50 transition active:scale-95">
            <MessageSquare className="w-4 h-4" /> Send SOS SMS
          </button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-2">Data Management</h2>
        <p className="text-sm text-slate-500 mb-4">Your health data is synced to your Supabase account. Resetting removes the saved records from your account.</p>
        <button onClick={onReset} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 text-sm font-semibold hover:bg-rose-50 transition active:scale-95">
          <Trash2 className="w-4 h-4" /> Reset All Data
        </button>
      </div>
    </div>
  );
}
