import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import HealthBadge from '../components/HealthBadge';
import { api } from '../api/client';

export default function Incidents({
  incidents = [],
  applications = [],
  onSelectIncident,
  onUpdateStatus,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [appFilter, setAppFilter] = useState('all');

  const filteredIncidents = incidents.filter((inc) => {
    const matchesSearch =
      inc.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.app_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inc.explanation && inc.explanation.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesSeverity =
      severityFilter === 'ALL' || inc.severity.toUpperCase() === severityFilter.toUpperCase();

    const matchesStatus =
      statusFilter === 'ALL' || inc.status.toUpperCase() === statusFilter.toUpperCase();

    const matchesApp =
      appFilter === 'all' || inc.app_id === appFilter;

    return matchesSearch && matchesSeverity && matchesStatus && matchesApp;
  });

  const activeCount = incidents.filter((i) => i.status === 'ACTIVE').length;
  const investigatingCount = incidents.filter((i) => i.status === 'INVESTIGATING').length;
  const resolvedCount = incidents.filter((i) => i.status === 'RESOLVED').length;

  return (
    <div className="space-y-5">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Incident Log &amp; Anomaly History
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Automated alerts logged when service telemetry breached the autoencoder's learned threshold.
          </p>
        </div>

        {/* Action Button: Export CSV */}
        <a
          href={api.getIncidentsCsvExportUrl()}
          download
          className="flex items-center gap-1.5 rounded bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 border border-slate-700 transition-colors shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </a>
      </div>

      {/* Incident Status Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          onClick={() => setStatusFilter('ACTIVE')}
          className={`cursor-pointer rounded-lg border p-3 transition-colors ${
            statusFilter === 'ACTIVE'
              ? 'border-rose-800 bg-rose-950/40 text-rose-300'
              : 'border-slate-800 bg-[#111827] text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex justify-between items-center text-xs font-semibold">
            <span>ACTIVE ALERTS</span>
            <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-white">{activeCount}</div>
        </div>

        <div
          onClick={() => setStatusFilter('INVESTIGATING')}
          className={`cursor-pointer rounded-lg border p-3 transition-colors ${
            statusFilter === 'INVESTIGATING'
              ? 'border-amber-800 bg-amber-950/40 text-amber-300'
              : 'border-slate-800 bg-[#111827] text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex justify-between items-center text-xs font-semibold">
            <span>UNDER INVESTIGATION</span>
            <Clock className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-white">{investigatingCount}</div>
        </div>

        <div
          onClick={() => setStatusFilter('RESOLVED')}
          className={`cursor-pointer rounded-lg border p-3 transition-colors ${
            statusFilter === 'RESOLVED'
              ? 'border-emerald-800 bg-emerald-950/40 text-emerald-300'
              : 'border-slate-800 bg-[#111827] text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex justify-between items-center text-xs font-semibold">
            <span>RESOLVED</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-white">{resolvedCount}</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#111827] p-3 text-xs">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search incident ID, service..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 pl-8 pr-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INVESTIGATING">Investigating</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={appFilter}
            onChange={(e) => setAppFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-300 focus:outline-none"
          >
            <option value="all">All Services</option>
            {applications.map((app) => (
              <option key={app.id} value={app.id}>
                {app.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden shadow-sm">
        {filteredIncidents.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">
            <ShieldCheck className="mx-auto h-8 w-8 text-emerald-500 mb-1.5" />
            No incidents found matching current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 text-[11px] font-medium">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-2.5">Service</th>
                  <th className="py-2.5 px-2.5">Summary</th>
                  <th className="py-2.5 px-2.5">Severity</th>
                  <th className="py-2.5 px-2.5">Score / MSE</th>
                  <th className="py-2.5 px-2.5">Status</th>
                  <th className="py-2.5 px-2.5">Timestamp</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-850 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-semibold text-sky-400 text-[11px]">
                      {inc.id}
                    </td>

                    <td className="py-2.5 px-2.5 font-semibold text-white">
                      {inc.app_name}
                    </td>

                    <td className="py-2.5 px-2.5 max-w-xs">
                      <div className="text-white text-xs truncate">{inc.title}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {inc.explanation}
                      </div>
                    </td>

                    <td className="py-2.5 px-2.5">
                      <HealthBadge status={inc.severity} size="sm" />
                    </td>

                    <td className="py-2.5 px-2.5">
                      <div className="font-bold font-mono text-slate-200 text-xs">
                        {inc.anomaly_score}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        MSE: {Number(inc.mse || 0).toFixed(3)}
                      </div>
                    </td>

                    <td className="py-2.5 px-2.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          inc.status === 'RESOLVED'
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                            : inc.status === 'INVESTIGATING'
                            ? 'bg-amber-950/60 text-amber-400 border-amber-800/60'
                            : 'bg-rose-950/60 text-rose-400 border-rose-800/60'
                        }`}
                      >
                        {inc.status}
                      </span>
                    </td>

                    <td className="py-2.5 px-2.5 text-slate-400 text-[10px]">
                      {new Date(inc.detected_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onSelectIncident(inc)}
                        className="rounded bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
