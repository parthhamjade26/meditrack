import { AppData, NavKey } from '@/types';
import { getLatestVitals, getVitalStatus, formatVitalValue, vitalTypeLabel, getOverallStatus, statusStyles } from '@/lib/health';
import { timeAgo, todayStr } from '@/lib/utils';
import { stockLevel } from '@/lib/stock';
import { Pill, ClipboardList, Stethoscope, TrendingUp, Calendar, Phone, AlertTriangle, ChevronRight, CheckCircle2, Clock, Package } from 'lucide-react';

export default function Dashboard({
  data,
  onNavigate,
}: {
  data: AppData;
  onNavigate: (k: NavKey) => void;
}) {
  const { profile, vitals, medications, symptoms, visits } = data;
  const latest = getLatestVitals(vitals);
  const overall = getOverallStatus(vitals);
  const overallStyle = statusStyles[overall];

  const today = todayStr();
  const todayDoses = data.doseLogs.filter((d) => d.date === today);
  const takenCount = todayDoses.filter((d) => d.taken).length;
  const totalMeds = medications.length;

  const upcomingFollowUps = visits
    .filter((v) => v.followUpDate && new Date(v.followUpDate).getTime() >= Date.now() - 86400000)
    .sort((a, b) => new Date(a.followUpDate!).getTime() - new Date(b.followUpDate!).getTime())
    .slice(0, 3);

  const recentSymptoms = symptoms.slice().sort((a, b) => b.timestamp - a.timestamp).slice(0, 3);

  const vitalCards = [
    { type: 'bp' },
    { type: 'sugar' },
    { type: 'temp' },
    { type: 'spo2' },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Hello, {profile.name || 'there'} 👋</h1>
          <p className="text-slate-500 text-sm mt-1">Here's your health overview for today.</p>
        </div>
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border ${overallStyle.bg} ${overallStyle.border}`}>
          <div className={`w-2 h-2 rounded-full ${overallStyle.dot} animate-pulse`} />
          <span className={`text-sm font-semibold ${overallStyle.text}`}>Overall: {overallStyle.label}</span>
        </div>
      </div>

      {/* Vitals cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-600" /> Latest Vitals
          </h2>
          <button onClick={() => onNavigate('vitals')} className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
            View all <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {vitalCards.map(({ type }) => {
            const v = latest.find((x) => x.type === type);
            const status = v ? getVitalStatus(v) : null;
            const st = status ? statusStyles[status.status] : null;
            return (
              <button
                key={type}
                onClick={() => onNavigate('vitals')}
                className="text-left bg-white rounded-2xl border border-slate-100 p-4 hover:shadow-md hover:border-slate-200 transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">{vitalTypeLabel(type)}</span>
                  {st && <div className={`w-2 h-2 rounded-full ${st.dot}`} />}
                </div>
                <div className="text-xl font-bold text-slate-800">
                  {v ? formatVitalValue(v) : '—'}
                </div>
                <div className={`text-xs mt-1 ${st ? st.text : 'text-slate-400'}`}>
                  {status ? status.detail : 'No data'}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  {v ? timeAgo(v.timestamp) : 'Record now'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Low stock alerts */}
      {(() => {
        const lowStock = medications.filter((m) => ['out', 'low'].includes(stockLevel(m.stock)));
        if (lowStock.length === 0) return null;
        return (
          <button
            onClick={() => onNavigate('medications')}
            className="w-full text-left bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 hover:bg-amber-100/60 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-amber-700">
                Medicine stock running low
              </div>
              <div className="text-xs text-amber-600/80 truncate">
                {lowStock.map((m) => `${m.name} (${m.stock} left)`).join(', ')}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-500 shrink-0" />
          </button>
        );
      })()}

      {/* Two column */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Medications today */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Pill className="w-4 h-4 text-teal-600" /> Today's Medications
            </h2>
            <button onClick={() => onNavigate('medications')} className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
              Manage <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          {totalMeds === 0 ? (
            <div className="text-center py-6 text-slate-400 text-sm">
              <Pill className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No medications added yet
            </div>
          ) : (
            <div className="space-y-2">
              {medications.slice(0, 4).map((m) => {
                const dose = todayDoses.find((d) => d.medId === m.id);
                const taken = dose?.taken;
                return (
                  <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${taken ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                      {taken ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-700 truncate">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.dosage} · {m.timeOfDay === 'night' ? 'Night' : 'Day'}</div>
                    </div>
                    <div className={`text-xs font-medium ${taken ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {taken ? 'Taken' : 'Pending'}
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <span>{takenCount} of {totalMeds} doses taken today</span>
                <div className="flex-1 mx-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${totalMeds ? (takenCount / totalMeds) * 100 : 0}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent symptoms + follow-ups */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-teal-600" /> Recent Symptoms
              </h2>
              <button onClick={() => onNavigate('symptoms')} className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
                View <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            {recentSymptoms.length === 0 ? (
              <div className="text-center py-4 text-slate-400 text-sm">No symptoms logged</div>
            ) : (
              <div className="space-y-2">
                {recentSymptoms.map((s) => (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${s.severity >= 8 ? 'bg-rose-100 text-rose-600' : s.severity >= 5 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      {s.severity}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-700 truncate">{s.symptom}</div>
                      <div className="text-xs text-slate-400">{timeAgo(s.timestamp)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-600" /> Upcoming Follow-ups
              </h2>
              <button onClick={() => onNavigate('visits')} className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
                View <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            {upcomingFollowUps.length === 0 ? (
              <div className="text-center py-4 text-slate-400 text-sm">No upcoming follow-ups</div>
            ) : (
              <div className="space-y-2">
                {upcomingFollowUps.map((v) => (
                  <div key={v.id} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-600 flex items-center justify-center">
                      <Stethoscope className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-700 truncate">{v.doctorName}</div>
                      <div className="text-xs text-slate-400">{v.followUpDate}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Emergency banner */}
      <div className="bg-gradient-to-r from-rose-50 to-rose-50/40 border border-rose-200 rounded-2xl p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-rose-700">Emergency SOS</div>
            <div className="text-xs text-rose-600/80">Quick access to emergency contact</div>
          </div>
        </div>
        <a
          href={`tel:${profile.emergencyContact}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 transition active:scale-95"
        >
          <Phone className="w-4 h-4" /> Call
        </a>
      </div>
    </div>
  );
}
