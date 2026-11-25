import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Clock,
  Layers,
  Save,
  CheckCircle2,
  BookOpen,
  User,
} from 'lucide-react';
import { api } from '../api/client';

export default function Settings() {
  const [intervalSeconds, setIntervalSeconds] = useState(2.0);
  const [enableCriticalToasts, setEnableCriticalToasts] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    api.getMonitoringStatus().then((res) => {
      if (res && res.interval_seconds) {
        setIntervalSeconds(res.interval_seconds);
      }
    }).catch(console.error);
  }, []);

  const handleSave = async () => {
    try {
      await api.setMonitoringConfig(Number(intervalSeconds));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 text-sky-400" />
            System &amp; Simulator Settings
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure telemetry streaming frequency, alert options, and review project documentation details.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 rounded bg-sky-600 hover:bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors shrink-0"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Settings</span>
        </button>
      </div>

      {saveSuccess && (
        <div className="p-3 rounded border border-emerald-800 bg-emerald-950/60 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>Settings updated successfully.</span>
        </div>
      )}

      {/* Simulator Stream Settings */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5 border-b border-slate-800 pb-2">
          <Clock className="h-4 w-4 text-slate-400" />
          Monitoring Cadence
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Telemetry Polling Interval
            </label>
            <select
              value={intervalSeconds}
              onChange={(e) => setIntervalSeconds(parseFloat(e.target.value))}
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:outline-none"
            >
              <option value="1.0">1.0 second (Fast Real-Time)</option>
              <option value="2.0">2.0 seconds (Default Recommended)</option>
              <option value="3.0">3.0 seconds (Balanced)</option>
              <option value="5.0">5.0 seconds (Low Resource Usage)</option>
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Controls how frequently the simulator generates observations and evaluates them via the Autoencoder.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Notification Banners
            </label>
            <div className="mt-2 flex items-center gap-2.5">
              <input
                type="checkbox"
                id="toastToggle"
                checked={enableCriticalToasts}
                onChange={(e) => setEnableCriticalToasts(e.target.checked)}
                className="h-4 w-4 accent-sky-600 rounded cursor-pointer"
              />
              <label htmlFor="toastToggle" className="text-xs text-slate-300 cursor-pointer">
                Show popup alerts on Critical and High severity anomalies
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Project & Academic Details (Human Project Touch) */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5 border-b border-slate-800 pb-2">
          <BookOpen className="h-4 w-4 text-sky-400" />
          Project &amp; Academic Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Project Title</span>
            <span className="font-medium text-white block mt-0.5">Application Performance Anomaly Detection Using Unsupervised Autoencoders</span>
          </div>

          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Machine Learning Framework</span>
            <span className="font-medium text-white block mt-0.5">PyTorch 2.14 (Symmetric Deep Autoencoder)</span>
            <span className="text-[10px] text-slate-400">7 Inputs &bull; 16 &bull; 8 &bull; 3 Latent &bull; 8 &bull; 16 &bull; 7 Outputs</span>
          </div>

          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Backend Architecture</span>
            <span className="font-medium text-white block mt-0.5">Python 3.13 / FastAPI REST API + Uvicorn</span>
            <span className="text-[10px] text-slate-400">SQLite persistence for telemetry &amp; incident logs</span>
          </div>

          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Frontend Stack</span>
            <span className="font-medium text-white block mt-0.5">React 19, Tailwind CSS, Recharts</span>
            <span className="text-[10px] text-slate-400">Built using Vite with clean engineering UI</span>
          </div>
        </div>
      </div>
    </div>
  );
}
