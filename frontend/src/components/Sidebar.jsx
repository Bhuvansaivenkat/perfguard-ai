import React from 'react';
import {
  LayoutDashboard,
  Server,
  LineChart,
  Activity,
  AlertTriangle,
  Database,
  Cpu,
  Settings,
  Shield,
  Layers,
} from 'lucide-react';

export default function Sidebar({ activePage, setActivePage, activeIncidentCount = 0 }) {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'applications', label: 'Services', icon: Server },
    { id: 'metrics', label: 'Live Metrics', icon: LineChart },
    { id: 'anomaly', label: 'Anomaly Detector', icon: Activity },
    { id: 'incidents', label: 'Incident Log', icon: AlertTriangle, badge: activeIncidentCount },
    { id: 'datasets', label: 'Datasets', icon: Database },
    { id: 'training', label: 'Model Training', icon: Cpu },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-60 flex-shrink-0 border-r border-slate-800 bg-[#0d1322] flex flex-col min-h-screen">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-800/80 gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-sm">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-bold text-white tracking-tight flex items-center gap-1">
            PerfGuard <span className="text-sky-400">AI</span>
          </div>
          <div className="text-[11px] text-slate-400 font-normal">
            Performance Monitor
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Monitoring
        </div>
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge > 0 && (
                <span className="flex h-4 min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-5 px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Machine Learning
        </div>
        {navItems.slice(5).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Project Specs Footer */}
      <div className="p-3 m-3 rounded-lg border border-slate-800/80 bg-slate-900/60">
        <div className="flex items-center gap-2 mb-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          <span className="text-[11px] font-semibold text-slate-300">PyTorch Autoencoder</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-normal">
          7 inputs &bull; 3 latent dims &bull; 95% dynamic MSE threshold
        </p>
      </div>
    </aside>
  );
}
