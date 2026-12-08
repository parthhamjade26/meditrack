import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { emptyData } from '@/types';
import type { NavKey } from '@/types';
import { useAppData } from '@/hooks/useAppData';
import { useStockAlerts } from '@/hooks/useStockAlerts';
import { useNightlyMedicationReminder } from '@/hooks/useNightlyMedicationReminder';
import { usePushReminders } from '@/hooks/usePushReminders';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import Auth from '@/components/Auth';
import Sidebar from '@/components/Sidebar';
import Onboarding from '@/components/Onboarding';
import Dashboard from '@/components/modules/Dashboard';
import Vitals from '@/components/modules/Vitals';
import Medications from '@/components/modules/Medications';
import Symptoms from '@/components/modules/Symptoms';
import DoctorVisits from '@/components/modules/DoctorVisits';
import Operations from '@/components/modules/Operations';
import Wellness from '@/components/modules/Wellness';
import Settings from '@/components/modules/Settings';
import { Menu, Heart, Phone } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('meditrack-theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('meditrack-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      setAuthError('');
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setSession(data.session);
      setAuthLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(error instanceof Error ? error.message : 'Could not check your sign-in status.');
      setAuthLoading(false);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-800">Connect Supabase</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Add your Supabase project URL and publishable (or anon) key to <code>.env.local</code>,
            then restart the development server. See <code>SUPABASE_SETUP.md</code> for setup instructions.
          </p>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Checking your account…</div>;
  }

  if (!session) return <Auth initialError={authError} />;

  return (
    <HealthApp
      key={session.user.id}
      user={session.user}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((current) => !current)}
    />
  );
}

function HealthApp({
  user,
  darkMode,
  onToggleDarkMode,
}: {
  user: User;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}) {
  const { data, setData, loading, error, saveError, saveStatus, retry, saveNow } = useAppData(user.id);
  const pushReminders = usePushReminders(user.id);
  const [nav, setNav] = useState<NavKey>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  useStockAlerts(data.medications);
  useNightlyMedicationReminder(data.medications);

  const signOut = async () => {
    if (!supabase) return;
    setActionError('');
    try {
      await saveNow();
      const { error: signOutFailure } = await supabase.auth.signOut();
      if (signOutFailure) throw signOutFailure;
    } catch (failure) {
      setActionError(failure instanceof Error ? failure.message : 'Could not sign out.');
    }
  };

  const handleReset = async () => {
    if (confirm('This will permanently delete ALL your health data. Are you sure?')) {
      setActionError('');
      try {
        await saveNow(emptyData);
        setData(emptyData);
        setNav('dashboard');
      } catch (failure) {
        setActionError(failure instanceof Error ? failure.message : 'Could not reset your health data.');
      }
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading your health data…</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold text-slate-800">Could not load your health data</h1>
          <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>
          <p className="mt-3 text-sm text-slate-500">
            Check the Supabase table and row-level security setup in <code>SUPABASE_SETUP.md</code>.
          </p>
          <div className="mt-5 flex gap-3">
            <button onClick={retry} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Retry</button>
            <button onClick={signOut} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">Sign out</button>
          </div>
        </div>
      </div>
    );
  }

  const isOnboarded = data.profile.name.trim() !== '';

  if (!isOnboarded) {
    return <Onboarding onSave={(profile) => setData((prev) => ({ ...prev, profile }))} onSignOut={signOut} />;
  }

  const navTitles: Record<NavKey, string> = {
    dashboard: 'Dashboard',
    vitals: 'Vitals',
    medications: 'Medications',
    symptoms: 'Symptoms',
    visits: 'Doctor Visits',
    operations: 'Operations',
    wellness: 'Wellness',
    settings: 'Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar active={nav} onNavigate={setNav} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setSidebarOpen(true)} className="text-slate-600 hover:text-slate-800">
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-500 to-teal-600 text-white flex items-center justify-center">
                <Heart className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-800 text-sm">{navTitles[nav]}</span>
            </div>
          </div>
          <a href={`tel:${data.profile.emergencyContact}`} className="w-9 h-9 rounded-lg bg-rose-500 text-white flex items-center justify-center active:scale-95 transition">
            <Phone className="w-4 h-4" />
          </a>
        </header>

        <header className="hidden lg:flex sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 h-16 items-center justify-between">
          <h1 className="text-lg font-semibold text-slate-800">{navTitles[nav]}</h1>
          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-500">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
            <a href={`tel:${data.profile.emergencyContact}`} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition active:scale-95">
              <Phone className="w-3.5 h-3.5" /> SOS
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto">
            {saveError && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{saveError}</p>}
            {!saveError && saveStatus === 'saving' && <p role="status" className="mb-4 text-xs text-slate-500">Saving your changes…</p>}
            {actionError && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>}
            {nav === 'dashboard' && <Dashboard data={data} onNavigate={setNav} />}
            {nav === 'vitals' && <Vitals data={data} setData={setData} />}
            {nav === 'medications' && <Medications data={data} setData={setData} />}
            {nav === 'symptoms' && <Symptoms data={data} setData={setData} />}
            {nav === 'visits' && <DoctorVisits data={data} setData={setData} />}
            {nav === 'operations' && <Operations data={data} setData={setData} />}
            {nav === 'wellness' && <Wellness data={data} />}
            {nav === 'settings' && (
              <Settings
                data={data}
                setData={setData}
                onReset={handleReset}
                userEmail={user.email ?? ''}
                onSignOut={signOut}
                pushReminders={pushReminders}
                darkMode={darkMode}
                onToggleDarkMode={onToggleDarkMode}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
