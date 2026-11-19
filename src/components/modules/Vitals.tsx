import { useState } from 'react';
import { AppData, VitalRecord, VitalType } from '@/types';
import { getVitalStatus, statusStyles, vitalTypeLabel, formatVitalValue } from '@/lib/health';
import { uid, formatDateTime } from '@/lib/utils';
import { VitalsChart } from '@/components/charts/Charts';
import { Plus, Activity, Trash2, X, TrendingUp } from 'lucide-react';

export default function Vitals({ data, setData }: { data: AppData; setData: (updater: (prev: AppData) => AppData) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<VitalType>('bp');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [sugar, setSugar] = useState('');
  const [temp, setTemp] = useState('');
  const [spo2, setSpo2] = useState('');
  const [note, setNote] = useState('');
  const [chartType, setChartType] = useState<VitalType>('bp');

  const reset = () => {
    setSystolic(''); setDiastolic(''); setSugar(''); setTemp(''); setSpo2(''); setNote('');
  };

  const save = () => {
    const rec: VitalRecord = {
      id: uid(),
      type,
      timestamp: Date.now(),
      note: note || undefined,
    };
    if (type === 'bp') { rec.systolic = Number(systolic); rec.diastolic = Number(diastolic); }
    if (type === 'sugar') rec.sugar = Number(sugar);
    if (type === 'temp') rec.temp = Number(temp);
    if (type === 'spo2') rec.spo2 = Number(spo2);

    setData((prev) => ({ ...prev, vitals: [rec, ...prev.vitals] }));
    reset();
    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({ ...prev, vitals: prev.vitals.filter((v) => v.id !== id) }));
  };

  const sorted = data.vitals.slice().sort((a, b) => b.timestamp - a.timestamp);

  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  const tabs: VitalType[] = ['bp', 'sugar', 'temp', 'spo2'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Vitals Tracker</h1>
          <p className="text-slate-500 text-sm mt-1">Record and monitor your health readings.</p>
        </div>
        <button onClick={() => { reset(); setShowForm(true); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
          <Plus className="w-4 h-4" /> Add Reading
        </button>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-600" /> Trend Chart
          </h2>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
            {tabs.map((t) => (
              <button key={t} onClick={() => setChartType(t)} className={`px-3 py-1 rounded-md text-xs font-medium transition ${chartType === t ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {vitalTypeLabel(t).split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
        <VitalsChart vitals={data.vitals} type={chartType} />
      </div>

      {/* History table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700">History</h2>
        </div>
        {sorted.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Activity className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No vitals recorded yet. Click "Add Reading" to start.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs">
                  <th className="text-left px-5 py-3 font-medium">Date</th>
                  <th className="text-left px-5 py-3 font-medium">Type</th>
                  <th className="text-left px-5 py-3 font-medium">Reading</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                  <th className="text-left px-5 py-3 font-medium">Note</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sorted.map((v) => {
                  const r = getVitalStatus(v);
                  const st = statusStyles[r.status];
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{formatDateTime(v.timestamp)}</td>
                      <td className="px-5 py-3 text-slate-700 font-medium">{vitalTypeLabel(v.type)}</td>
                      <td className="px-5 py-3 text-slate-800 font-semibold">{formatVitalValue(v)}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${st.bg} ${st.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {r.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-500 max-w-[200px] truncate">{v.note || '—'}</td>
                      <td className="px-5 py-3">
                        <button onClick={() => remove(v.id)} className="text-slate-300 hover:text-rose-500 transition">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Add Vital Reading</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {tabs.map((t) => (
                    <button key={t} onClick={() => { setType(t); reset(); }} className={`px-2 py-2 rounded-lg text-xs font-medium border transition ${type === t ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                      {vitalTypeLabel(t).split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {type === 'bp' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1.5 block">Systolic (mmHg)</label>
                    <input type="number" className={inputCls} placeholder="120" value={systolic} onChange={(e) => setSystolic(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1.5 block">Diastolic (mmHg)</label>
                    <input type="number" className={inputCls} placeholder="80" value={diastolic} onChange={(e) => setDiastolic(e.target.value)} />
                  </div>
                </div>
              )}
              {type === 'sugar' && (
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Blood Sugar (mg/dL)</label>
                  <input type="number" className={inputCls} placeholder="110" value={sugar} onChange={(e) => setSugar(e.target.value)} />
                </div>
              )}
              {type === 'temp' && (
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Body Temp (°F)</label>
                  <input type="number" step="0.1" className={inputCls} placeholder="98.6" value={temp} onChange={(e) => setTemp(e.target.value)} />
                </div>
              )}
              {type === 'spo2' && (
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">SpO2 (%)</label>
                  <input type="number" className={inputCls} placeholder="98" value={spo2} onChange={(e) => setSpo2(e.target.value)} />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Note (optional)</label>
                <input className={inputCls} placeholder="After morning walk" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>

              <button onClick={save} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-[0.98]">
                Save Reading
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
