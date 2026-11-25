import React from 'react';
import {
  X,
  AlertTriangle,
  Clock,
  Activity,
  Wrench,
  CheckCircle,
} from 'lucide-react';
import HealthBadge from './HealthBadge';

export default function IncidentDetailModal({ incident, onClose, onUpdateStatus }) {
  if (!incident) return null;

  const snapshot = incident.metrics_snapshot || {};
  const recs = incident.recommendations || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] shadow-xl p-5 text-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-sky-400 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded">
                {incident.id}
              </span>
              <HealthBadge status={incident.severity} size="sm" />
              <span
                className={`text-[11px] px-2 py-0.5 rounded font-semibold border ${
                  incident.status === 'RESOLVED'
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                    : incident.status === 'INVESTIGATING'
                    ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                    : 'bg-rose-950/60 text-rose-300 border-rose-800'
                }`}
              >
                {incident.status}
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold text-white tracking-tight">{incident.title}</h2>
            <div className="mt-1 flex items-center gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Detected: {new Date(incident.detected_at).toLocaleString()}
              </span>
              <span>Service: <strong className="text-slate-300">{incident.app_name}</strong></span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diagnostic Notes Section */}
        <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
          <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-sky-400" />
            <span>Diagnostic Summary</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {incident.explanation || 'Reconstruction error exceeded normal statistical threshold.'}
          </p>

          <div className="mt-3 grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800 text-[11px]">
            <div>
              <span className="text-slate-400 block">Anomaly Score</span>
              <span className="text-sm font-bold text-slate-200">{incident.anomaly_score} / 100</span>
            </div>
            <div>
              <span className="text-slate-400 block">Reconstruction MSE</span>
              <span className="text-sm font-mono font-bold text-slate-200">{Number(incident.mse || 0).toFixed(4)}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Baseline Threshold</span>
              <span className="text-sm font-mono text-slate-400">{Number(incident.threshold || 0).toFixed(4)}</span>
            </div>
          </div>
        </div>

        {/* Possible Root Causes */}
        <div className="mt-4">
          <h3 className="text-xs font-semibold text-slate-300 mb-1.5">
            Possible Root Causes
          </h3>
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-200">
              <span>{incident.root_cause || 'Multivariate metric spike'}</span>
              <span className="text-[10px] text-slate-400 uppercase font-mono">Matched Pattern</span>
            </div>
          </div>
        </div>

        {/* Suggested Actions */}
        {recs.length > 0 && (
          <div className="mt-4">
            <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
              <Wrench className="w-3.5 h-3.5 text-emerald-400" />
              <span>Recommended Actions</span>
            </h3>
            <ul className="space-y-1.5 text-xs">
              {recs.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded border border-slate-800 bg-slate-900/40 p-2 text-slate-300"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Telemetry Snapshot Grid */}
        {Object.keys(snapshot).length > 0 && (
          <div className="mt-4">
            <h3 className="text-xs font-semibold text-slate-300 mb-2">
              Telemetry Snapshot at Incident Time
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">CPU</span>
                <span className="text-xs font-bold text-sky-400">{snapshot.cpu_utilization}%</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Memory</span>
                <span className="text-xs font-bold text-purple-400">{snapshot.memory_utilization}%</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Latency</span>
                <span className="text-xs font-bold text-amber-400">{snapshot.response_time} ms</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Error Rate</span>
                <span className="text-xs font-bold text-rose-400">{snapshot.error_rate}%</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Request Rate</span>
                <span className="text-xs font-bold text-emerald-400">{snapshot.request_rate} rps</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Network</span>
                <span className="text-xs font-bold text-sky-400">{snapshot.network_latency} ms</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Disk I/O</span>
                <span className="text-xs font-bold text-pink-400">{snapshot.disk_io} MB/s</span>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
                <span className="text-slate-400 block text-[10px]">Severity</span>
                <span className="text-xs font-bold text-rose-300">{incident.severity}</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
          <div className="flex gap-2">
            {incident.status !== 'INVESTIGATING' && incident.status !== 'RESOLVED' && (
              <button
                onClick={() => onUpdateStatus(incident.id, 'INVESTIGATING')}
                className="rounded bg-amber-700/80 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-600 transition-colors"
              >
                Mark Investigating
              </button>
            )}
            {incident.status !== 'RESOLVED' && (
              <button
                onClick={() => onUpdateStatus(incident.id, 'RESOLVED')}
                className="rounded bg-emerald-700/80 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
              >
                Mark Resolved
              </button>
            )}
            {incident.status === 'RESOLVED' && (
              <button
                onClick={() => onUpdateStatus(incident.id, 'ACTIVE')}
                className="rounded bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition-colors"
              >
                Reopen
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
