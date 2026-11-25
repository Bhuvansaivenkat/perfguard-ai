import React, { useState } from 'react';
import {
  Play,
  Square,
  Zap,
  RefreshCw,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';

export default function Header({
  isMonitoring,
  onToggleMonitoring,
  systemHealth = 100,
  onRefresh,
  onInjectAnomaly,
  applications = [],
  activePageTitle = 'Dashboard',
}) {
  const [showInjectModal, setShowInjectModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState('app-payment');
  const [selectedArchetype, setSelectedArchetype] = useState('cpu_spike');
  const [isInjecting, setIsInjecting] = useState(false);

  const archetypes = [
    { id: 'cpu_spike', name: 'CPU Spike (94% CPU, 2,800ms Latency)' },
    { id: 'memory_leak', name: 'Memory Leak (98% Mem, 320 MB/s Disk Swap)' },
    { id: 'error_storm', name: 'Cascading 5xx Errors (45% Error Rate)' },
    { id: 'network_choke', name: 'Network Congestion (380ms Network Latency)' },
    { id: 'disk_burst', name: 'Heavy Disk I/O (450 MB/s Disk Write)' },
  ];

  const handleInject = async () => {
    setIsInjecting(true);
    try {
      await onInjectAnomaly(selectedApp, selectedArchetype);
      setShowInjectModal(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsInjecting(false);
    }
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-[#0d1322] px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <h1 className="text-base font-semibold text-white tracking-tight">{activePageTitle}</h1>
        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-800">
          <span className="rounded bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300 border border-slate-700">
            Local Deployment
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Stream Status Indicator */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-md border border-slate-800 bg-slate-900/80 text-xs">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isMonitoring ? 'bg-emerald-500' : 'bg-slate-500'
            }`}
          ></span>
          <span className={`text-[11px] font-medium ${isMonitoring ? 'text-emerald-400' : 'text-slate-400'}`}>
            {isMonitoring ? 'Monitoring Active' : 'Monitoring Paused'}
          </span>
        </div>

        {/* Start / Stop Monitoring Button */}
        <button
          onClick={onToggleMonitoring}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
            isMonitoring
              ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              : 'bg-emerald-900/60 text-emerald-300 border-emerald-700 hover:bg-emerald-800/60'
          }`}
        >
          {isMonitoring ? (
            <>
              <Square className="h-3 w-3" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-emerald-300" />
              <span>Resume</span>
            </>
          )}
        </button>

        {/* Inject Anomaly Simulator Trigger */}
        <div className="relative">
          <button
            onClick={() => setShowInjectModal(!showInjectModal)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-sky-700 hover:bg-sky-600 text-white border border-sky-600 transition-colors"
            title="Inject simulated metric anomaly for demonstration"
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            <span>Simulate Anomaly</span>
            <ChevronDown className="h-3 w-3" />
          </button>

          {showInjectModal && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <AlertCircle className="h-4 w-4 text-sky-400" />
                  <span>Simulate Test Failure</span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Target Service</label>
                  <select
                    value={selectedApp}
                    onChange={(e) => setSelectedApp(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200 focus:outline-none"
                  >
                    {applications.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.name} ({app.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Anomaly Type</label>
                  <select
                    value={selectedArchetype}
                    onChange={(e) => setSelectedArchetype(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200 focus:outline-none"
                  >
                    {archetypes.map((arch) => (
                      <option key={arch.id} value={arch.id}>
                        {arch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => setShowInjectModal(false)}
                    className="flex-1 py-1 rounded border border-slate-700 text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleInject}
                    disabled={isInjecting}
                    className="flex-1 py-1 rounded bg-sky-600 font-semibold text-white hover:bg-sky-500"
                  >
                    {isInjecting ? 'Triggering...' : 'Inject Anomaly'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* System Health Score */}
        <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs">
          <span className="text-slate-400 text-[11px]">System Health:</span>
          <span
            className={`font-semibold ${
              systemHealth >= 90
                ? 'text-emerald-400'
                : systemHealth >= 70
                ? 'text-amber-400'
                : 'text-rose-400'
            }`}
          >
            {systemHealth}%
          </span>
        </div>

        {/* Refresh Button */}
        <button
          onClick={onRefresh}
          className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
          title="Refresh data"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
