import { useState, useEffect } from 'react';
import { AppData, Medication } from '@/types';
import { uid, todayStr } from '@/lib/utils';
import { Plus, Pill, Trash2, X, CheckCircle2, Clock, Bell, Pencil, Volume2 } from 'lucide-react';

export default function Medications({ data, setData }: { data: AppData; setData: (updater: (prev: AppData) => AppData) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Medication | null>(null);
  const [form, setForm] = useState({ name: '', dosage: '', time: '08:00', frequency: 'Once daily', notes: '' });
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', dosage: '', time: '08:00', frequency: 'Once daily', notes: '' });
    setShowForm(true);
  };

  const openEdit = (m: Medication) => {
    setEditing(m);
    setForm({ name: m.name, dosage: m.dosage, time: m.time, frequency: m.frequency, notes: m.notes || '' });
    setShowForm(true);
  };

  const save = () => {
    if (!form.name.trim()) return;
    if (editing) {
      setData((prev) => ({
        ...prev,
        medications: prev.medications.map((m) => (m.id === editing.id ? { ...m, ...form } : m)),
      }));
    } else {
      const med: Medication = { id: uid(), createdAt: Date.now(), ...form };
      setData((prev) => ({ ...prev, medications: [...prev.medications, med] }));
    }
    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({
      ...prev,
      medications: prev.medications.filter((m) => m.id !== id),
      doseLogs: prev.doseLogs.filter((d) => d.medId !== id),
    }));
  };

  const today = todayStr();

  const getDose = (medId: string) => data.doseLogs.find((d) => d.medId === medId && d.date === today);

  const toggleDose = (medId: string) => {
    const existing = getDose(medId);
    if (existing) {
      setData((prev) => ({
        ...prev,
        doseLogs: prev.doseLogs.map((d) =>
          d.id === existing.id ? { ...d, taken: !d.taken, takenAt: !d.taken ? Date.now() : undefined } : d
        ),
      }));
    } else {
      setData((prev) => ({
        ...prev,
        doseLogs: [...prev.doseLogs, { id: medId + '_' + today, medId, date: today, taken: true, takenAt: Date.now() }],
      }));
    }
  };

  const playAlert = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch { /* audio not available */ }
  };

  // Check for due medications
  const nowStr = new Date(now).toTimeString().slice(0, 5);
  const dueMeds = data.medications.filter((m) => {
    const dose = getDose(m.id);
    return !dose?.taken && m.time <= nowStr;
  });

  useEffect(() => {
    if (dueMeds.length > 0 && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('MediTrack Reminder', {
          body: `Time to take: ${dueMeds.map((m) => m.name).join(', ')}`,
        });
      }
    }
  }, [dueMeds.length]);

  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  const sortedMeds = data.medications.slice().sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Medications</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your medicine reminders and track doses.</p>
        </div>
        <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
          <Plus className="w-4 h-4" /> Add Medicine
        </button>
      </div>

      {dueMeds.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center animate-pulse">
            <Bell className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-amber-700">Reminder: {dueMeds.length} medicine{dueMeds.length > 1 ? 's' : ''} due</div>
            <div className="text-xs text-amber-600/80">{dueMeds.map((m) => m.name).join(', ')}</div>
          </div>
          <button onClick={playAlert} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition">
            <Volume2 className="w-3.5 h-3.5" /> Test Alert
          </button>
        </div>
      )}

      {data.medications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <Pill className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No medications added yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedMeds.map((m) => {
            const dose = getDose(m.id);
            const taken = dose?.taken;
            return (
              <div key={m.id} className={`bg-white rounded-2xl border p-5 transition ${taken ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-100'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${taken ? 'bg-emerald-100 text-emerald-600' : 'bg-teal-100 text-teal-600'}`}>
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.dosage} · {m.frequency}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(m)} className="text-slate-300 hover:text-teal-500 transition p-1">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(m.id)} className="text-slate-300 hover:text-rose-500 transition p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium">{m.time}</span>
                    {m.notes && <span className="text-xs text-slate-400">· {m.notes}</span>}
                  </div>
                  <button
                    onClick={() => toggleDose(m.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition active:scale-95 ${
                      taken
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {taken ? 'Taken' : 'Mark Taken'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">{editing ? 'Edit Medicine' : 'Add Medicine'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Medicine Name</label>
                <input className={inputCls} placeholder="Metformin" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Dosage</label>
                  <input className={inputCls} placeholder="500mg" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Time</label>
                  <input type="time" className={inputCls} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Frequency</label>
                <select className={inputCls} value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                  <option>Once daily</option>
                  <option>Twice daily</option>
                  <option>Three times daily</option>
                  <option>As needed</option>
                  <option>Weekly</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Notes (optional)</label>
                <input className={inputCls} placeholder="Take with food" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button onClick={save} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-[0.98]">
                {editing ? 'Update' : 'Add'} Medicine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
