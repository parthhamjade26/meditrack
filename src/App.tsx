import { useState, useEffect } from 'react';
import { NavKey, AppData, emptyData } from '@/types';
import { useAppData } from '@/hooks/useAppData';
import Sidebar from '@/components/Sidebar';
import Onboarding from '@/components/Onboarding';
import Dashboard from '@/components/modules/Dashboard';
import Vitals from '@/components/modules/Vitals';
import Medications from '@/components/modules/Medications';
import Symptoms from '@/components/modules/Symptoms';
import DoctorVisits from '@/components/modules/DoctorVisits';
import Wellness from '@/components/modules/Wellness';
import Settings from '@/components/modules/Settings';
import { Menu, Heart, Phone } from 'lucide-react';

const STORAGE_KEY = 'meditrack_data_v1';

export default function App() {
  const { data, setData } = useAppData();
  const [nav, setNav] = useState<NavKey>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const isOnboarded = data.profile.name.trim() !== '';

  const handleReset = () => {
    if (confirm('This will permanently delete ALL your health data. Are you sure?')) {
      localStorage.removeItem(STORAGE_KEY);
      setData(emptyData);
      setNav('dashboard');
    }
  };

  if (!isOnboarded) {
    return <Onboarding onSave={(profile) => setData((prev) => ({ ...prev, profile }))} />;
  }

  const navTitles: Record<NavKey, string> = {
    dashboard: 'Dashboard',
    vitals: 'Vitals',
    medications: 'Medications',
    symptoms: 'Symptoms',
    visits: 'Doctor Visits',
    wellness: 'Wellness',
    settings: 'Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar active={nav} onNavigate={setNav} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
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

        {/* Desktop header */}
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

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto">
            {nav === 'dashboard' && <Dashboard data={data} onNavigate={setNav} />}
            {nav === 'vitals' && <Vitals data={data} setData={setData} />}
            {nav === 'medications' && <Medications data={data} setData={setData} />}
            {nav === 'symptoms' && <Symptoms data={data} setData={setData} />}
            {nav === 'visits' && <DoctorVisits data={data} setData={setData} />}
            {nav === 'wellness' && <Wellness data={data} />}
            {nav === 'settings' && <Settings data={data} setData={setData} onReset={handleReset} />}
          </div>
        </main>
      </div>
    </div>
  );
}
