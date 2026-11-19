import { useState, useEffect, useRef, useCallback } from 'react';
import { AppData } from '@/types';
import { getLatestVitals, getVitalStatus } from '@/lib/health';
import { Sparkles, Heart, Apple, Dumbbell, Play, Pause, RotateCcw, Wind } from 'lucide-react';

type Phase = 'inhale' | 'hold' | 'exhale' | 'rest';

const PHASE_DURATIONS: Record<Phase, number> = { inhale: 4, hold: 7, exhale: 8, rest: 1 };
const PHASE_LABELS: Record<Phase, string> = { inhale: 'Breathe In', hold: 'Hold', exhale: 'Breathe Out', rest: 'Rest' };
const PHASE_ORDER: Phase[] = ['inhale', 'hold', 'exhale', 'rest'];

export default function Wellness({ data }: { data: AppData }) {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase>('inhale');
  const [countdown, setCountdown] = useState(4);
  const [cycles, setCycles] = useState(0);
  const timerRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    setRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const reset = useCallback(() => {
    stop();
    setPhase('inhale');
    setCountdown(4);
    setCycles(0);
  }, [stop]);

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      setCountdown((cd) => {
        if (cd <= 1) {
          setPhase((p) => {
            const idx = PHASE_ORDER.indexOf(p);
            const next = PHASE_ORDER[(idx + 1) % PHASE_ORDER.length];
            if (next === 'inhale') setCycles((c) => c + 1);
            return next;
          });
          return 0;
        }
        return cd - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running]);

  // keep countdown synced with phase
  useEffect(() => {
    setCountdown(PHASE_DURATIONS[phase]);
  }, [phase]);

  const scale = phase === 'inhale' ? 1 + (4 - countdown) * 0.2 : phase === 'exhale' ? 1.8 - (8 - countdown) * 0.2 : phase === 'hold' ? 1.8 : 1;
  const opacity = phase === 'rest' ? 0.4 : 0.8;

  // Tips based on vitals
  const latest = getLatestVitals(data.vitals);
  const tips = generateTips(latest.map((v) => getVitalStatus(v)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Wellness Hub</h1>
        <p className="text-slate-500 text-sm mt-1">Personalized tips and stress-relief tools based on your health data.</p>
      </div>

      {/* Breathing game */}
      <div className="bg-gradient-to-br from-teal-50 via-cyan-50/50 to-slate-50 rounded-2xl border border-teal-100 p-6 sm:p-8">
        <div className="text-center mb-6">
          <h2 className="text-lg font-semibold text-slate-800 flex items-center justify-center gap-2">
            <Wind className="w-5 h-5 text-teal-600" /> 4-7-8 Breathing Exercise
          </h2>
          <p className="text-sm text-slate-500 mt-1">A calming technique: inhale 4s, hold 7s, exhale 8s.</p>
        </div>

        <div className="flex flex-col items-center justify-center py-8">
          {/* Breathing circle */}
          <div className="relative w-48 h-48 flex items-center justify-center mb-6">
            <div
              className="absolute inset-0 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 transition-all ease-in-out"
              style={{
                transform: `scale(${scale})`,
                opacity,
                transitionDuration: `${phase === 'hold' ? '200ms' : '1000ms'}`,
              }}
            />
            <div className="absolute inset-0 rounded-full border-2 border-teal-200/50" />
            <div className="relative z-10 text-center text-white">
              <div className="text-lg font-semibold drop-shadow">{running ? PHASE_LABELS[phase] : 'Ready?'}</div>
              {running && <div className="text-3xl font-bold drop-shadow-lg">{countdown}</div>}
            </div>
          </div>

          {cycles > 0 && (
            <div className="text-sm text-slate-500 mb-4">Cycles completed: <span className="font-semibold text-teal-600">{cycles}</span></div>
          )}

          <div className="flex items-center gap-3">
            {!running ? (
              <button onClick={() => setRunning(true)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
                <Play className="w-4 h-4" /> Start
              </button>
            ) : (
              <button onClick={stop} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-300 transition active:scale-95">
                <Pause className="w-4 h-4" /> Pause
              </button>
            )}
            <button onClick={reset} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition active:scale-95">
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Tips cards */}
      <div>
        <h2 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-teal-600" /> Daily Health Tips
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tips.diet.map((tip, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                  <Apple className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-800">{tip.title}</div>
                  <div className="text-sm text-slate-500 mt-1">{tip.body}</div>
                </div>
              </div>
            </div>
          ))}
          {tips.exercise.map((tip, i) => (
            <div key={`e${i}`} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-800">{tip.title}</div>
                  <div className="text-sm text-slate-500 mt-1">{tip.body}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Wellness quote */}
      <div className="bg-gradient-to-r from-teal-500 to-teal-600 rounded-2xl p-6 text-white text-center">
        <Heart className="w-6 h-6 mx-auto mb-2" />
        <p className="text-sm font-medium">"Take care of your body. It's the only place you have to live."</p>
        <p className="text-xs text-teal-100 mt-1">— Jim Rohn</p>
      </div>
    </div>
  );
}

interface Tip { title: string; body: string; }

function generateTips(statuses: { status: string }[]): { diet: Tip[]; exercise: Tip[] } {
  const hasHighBP = statuses.some((s) => s.status === 'warning' || s.status === 'critical');
  const hasCritical = statuses.some((s) => s.status === 'critical');

  const diet: Tip[] = hasHighBP
    ? [
        { title: 'Low-Sodium Diet', body: 'Limit salt to under 1500mg daily. Choose fresh fruits, vegetables, and whole grains to help manage blood pressure.' },
        { title: 'Potassium-Rich Foods', body: 'Bananas, spinach, and sweet potatoes can help balance sodium levels and support heart health.' },
      ]
    : [
        { title: 'Balanced Nutrition', body: 'Aim for a colorful plate: half vegetables, quarter lean protein, quarter whole grains for sustained energy.' },
        { title: 'Stay Hydrated', body: 'Drink 8 glasses of water daily. Proper hydration supports circulation and helps regulate body temperature.' },
      ];

  const exercise: Tip[] = hasCritical
    ? [
        { title: 'Gentle Movement', body: 'Start with light walking or stretching for 10-15 minutes. Consult your doctor before increasing intensity.' },
        { title: 'Breathing & Relaxation', body: 'Practice deep breathing or meditation for 5 minutes daily to reduce stress and support recovery.' },
      ]
    : [
        { title: '30 Minutes Daily', body: 'Brisk walking, cycling, or swimming for 30 minutes most days keeps your heart strong and vitals in range.' },
        { title: 'Strength Training', body: 'Light resistance exercises 2-3 times per week improves metabolism and supports bone health.' },
      ];

  return { diet, exercise };
}
