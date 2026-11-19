import { useState } from 'react';
import { AppData, SymptomEntry } from '@/types';
import { uid, formatDate } from '@/lib/utils';
import { SymptomChart } from '@/components/charts/Charts';
import { Plus, ClipboardList, Trash2, X } from 'lucide-react';

export default function Symptoms({ data, setData }: { data: AppData; setData: (updater: (prev: AppData) => AppData) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [symptom, setSymptom] = useState('');
  const [severity, setSeverity] = useState(5);
  const [note, setNote] = useState('');

  const save = () => {
    if (!symptom.trim()) return;
    const entry: SymptomEntry = {
      id: uid(),
      symptom: symptom.trim(),
      severity,
      note: note || undefined,
      timestamp: Date.now(),
    };
    setData((prev) => ({ ...prev, symptoms: [entry, ...prev.symptoms] }));
    setSymptom(''); setSeverity(5); setNote('');
    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({ ...prev, symptoms: prev.symptoms.filter((s) => s.id !== id) }));
  };

  const sorted = data.symptoms.slice().sort((a, b) => b.timestamp - a.timestamp);
  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  const sevColor = (s: number) => s >= 8 ? 'text-rose-600 bg-rose-100' : s >= 5 ? 'text-amber-600 bg-amber-100' : 'text-emerald-600 bg-emerald-100';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Symptom Diary</h1>
          <p className="text-slate-500 text-sm mt-1">Track how you feel over time with a visual graph.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
          <Plus className="w-4 h-4" /> Log Symptom
        </button>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Symptom Intensity Over Time</h2>
        <SymptomChart symptoms={data.symptoms} />
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700">All Entries</h2>
        </div>
        {sorted.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No symptoms logged yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {sorted.map((s) => (
              <div key={s.id} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50/50 transition">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${sevColor(s.severity)}`}>
                  {s.severity}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-700">{s.symptom}</div>
                  <div className="text-xs text-slate-400">{formatDate(s.timestamp)}{s.note ? ` · ${s.note}` : ''}</div>
                </div>
                <div className="hidden sm:flex gap-0.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className={`w-1 rounded-full ${i < s.severity ? (s.severity >= 8 ? 'bg-rose-400' : s.severity >= 5 ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-slate-100'}`} style={{ height: `${8 + i * 1.5}px` }} />
                  ))}
                </div>
                <button onClick={() => remove(s.id)} className="text-slate-300 hover:text-rose-500 transition">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Log Symptom</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Symptom</label>
                <input className={inputCls} placeholder="Headache, fatigue, etc." value={symptom} onChange={(e) => setSymptom(e.target.value)} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Severity</label>
                  <span className={`text-sm font-bold px-2.5 py-0.5 rounded-lg ${sevColor(severity)}`}>{severity}/10</span>
                </div>
                <input type="range" min="1" max="10" value={severity} onChange={(e) => setSeverity(Number(e.target.value))} className="w-full accent-teal-500" />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>Mild</span><span>Moderate</span><span>Severe</span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Notes (optional)</label>
                <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Felt dizzy after standing up" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <button onClick={save} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-[0.98]">
                Save Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
