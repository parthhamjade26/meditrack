import { NavKey } from '@/types';
import { LayoutDashboard, Activity, Pill, ClipboardList, Stethoscope, Sparkles, Settings, Heart, X, Scissors } from 'lucide-react';

const navItems: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'vitals', label: 'Vitals', icon: Activity },
  { key: 'medications', label: 'Medications', icon: Pill },
  { key: 'symptoms', label: 'Symptoms', icon: ClipboardList },
  { key: 'visits', label: 'Doctor Visits', icon: Stethoscope },
  { key: 'operations', label: 'Operations', icon: Scissors },
  { key: 'wellness', label: 'Wellness', icon: Sparkles },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  active,
  onNavigate,
  open,
  onClose,
}: {
  active: NavKey;
  onNavigate: (k: NavKey) => void;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-30 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-500/30">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-800 leading-none">MediTrack</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Health Companion</div>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  onNavigate(item.key);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition group ${
                  isActive
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                {item.label}
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-teal-500" />}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-100">
          <div className="text-[10px] text-slate-400 text-center">v1.0 · Local Storage</div>
        </div>
      </aside>
    </>
  );
}
