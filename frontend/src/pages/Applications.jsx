import React, { useState } from 'react';
import {
  Server,
  Search,
  Filter,
  Zap,
  Activity,
} from 'lucide-react';
import HealthBadge from '../components/HealthBadge';

export default function Applications({
  applications = [],
  onInjectAnomaly,
  onInspectInMetrics,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedAppForInject, setSelectedAppForInject] = useState(null);

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.tier.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      app.status.toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Server className="h-4 w-4 text-sky-400" />
            Monitored Services
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Active application services evaluated by the background Autoencoder model.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Filter services..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="rounded border border-slate-700 bg-slate-950 pl-8 pr-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none w-48"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-950 border border-slate-700 rounded px-2 py-1">
            <Filter className="h-3 w-3 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="HEALTHY">Healthy</option>
              <option value="WARNING">Warning</option>
              <option value="ANOMALOUS">Anomalous</option>
            </select>
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 text-[11px] font-medium">
                <th className="py-2.5 px-3">Service Name</th>
                <th className="py-2.5 px-2.5">Category</th>
                <th className="py-2.5 px-2.5">CPU</th>
                <th className="py-2.5 px-2.5">Memory</th>
                <th className="py-2.5 px-2.5">Response Time</th>
                <th className="py-2.5 px-2.5">Error Rate</th>
                <th className="py-2.5 px-2.5">Health Status</th>
                <th className="py-2.5 px-2.5">Anomaly Score</th>
                <th className="py-2.5 px-2.5">Last Check</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-850 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-white text-xs">{app.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 max-w-xs truncate">{app.description}</div>
                  </td>

                  <td className="py-3 px-2.5">
                    <span className="font-mono px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                      {app.tier}
                    </span>
                  </td>

                  <td className="py-3 px-2.5">
                    <div className="font-mono text-sky-400 font-semibold">{app.current_cpu}%</div>
                  </td>

                  <td className="py-3 px-2.5">
                    <div className="font-mono text-purple-400 font-semibold">{app.current_memory}%</div>
                  </td>

                  <td className="py-3 px-2.5">
                    <div className="font-mono text-amber-400 font-semibold">{app.current_response_time} ms</div>
                  </td>

                  <td className="py-3 px-2.5">
                    <div
                      className={`font-mono font-semibold ${
                        app.current_error_rate > 2.0 ? 'text-rose-400' : 'text-slate-300'
                      }`}
                    >
                      {app.current_error_rate}%
                    </div>
                  </td>

                  <td className="py-3 px-2.5">
                    <HealthBadge status={app.status} size="sm" />
                  </td>

                  <td className="py-3 px-2.5">
                    <span
                      className={`font-bold font-mono text-[11px] ${
                        app.current_score >= 65
                          ? 'text-rose-400'
                          : app.current_score >= 50
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {app.current_score} / 100
                    </span>
                  </td>

                  <td className="py-3 px-2.5 text-slate-400 text-[10px]">
                    {app.last_monitored
                      ? new Date(app.last_monitored).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Recently'}
                  </td>

                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onInspectInMetrics(app.id)}
                        className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors flex items-center gap-1"
                        title="View metric history"
                      >
                        <Activity className="h-3 w-3" />
                        <span>Charts</span>
                      </button>

                      <button
                        onClick={() => setSelectedAppForInject(app)}
                        className="rounded bg-sky-950 px-2 py-1 text-[11px] font-medium text-sky-300 border border-sky-800 hover:bg-sky-900 transition-colors flex items-center gap-1"
                        title="Inject test failure"
                      >
                        <Zap className="h-3 w-3" />
                        <span>Test</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Test Anomaly Modal */}
      {selectedAppForInject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-sky-400" />
              Simulate Failure on {selectedAppForInject.name}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Select an operational issue to simulate on this service's telemetry stream:
            </p>

            <div className="mt-3 space-y-1.5">
              {[
                { id: 'cpu_spike', title: 'CPU Spike (94% CPU, 2,800ms Latency)' },
                { id: 'memory_leak', title: 'Memory Leak (98% Mem, 320 MB/s Disk Swap)' },
                { id: 'error_storm', title: 'Cascading 5xx Errors (45% Error Rate)' },
                { id: 'network_choke', title: 'Network Congestion (380ms Latency)' },
                { id: 'disk_burst', title: 'Heavy Disk I/O (450 MB/s Write)' },
              ].map((arch) => (
                <button
                  key={arch.id}
                  onClick={async () => {
                    await onInjectAnomaly(selectedAppForInject.id, arch.id);
                    setSelectedAppForInject(null);
                  }}
                  className="w-full text-left p-2.5 rounded border border-slate-800 bg-slate-950 hover:border-sky-600 text-xs font-medium text-slate-200 transition-colors flex items-center justify-between"
                >
                  <span>{arch.title}</span>
                  <Zap className="h-3 w-3 text-sky-400" />
                </button>
              ))}
            </div>

            <div className="mt-4 pt-2.5 border-t border-slate-800 text-right">
              <button
                onClick={() => setSelectedAppForInject(null)}
                className="px-3 py-1 rounded border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
