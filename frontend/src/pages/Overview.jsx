import React, { useState, useEffect } from 'react';
import {
  Server,
  ShieldCheck,
  AlertTriangle,
  Activity,
  ArrowRight,
  Terminal,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import StatCard from '../components/StatCard';
import HealthBadge from '../components/HealthBadge';

export default function Overview({
  summary,
  applications,
  metricsHistory,
  onSelectIncident,
  onNavigate,
}) {
  const healthyApps = summary?.healthy_applications ?? 0;
  const totalApps = summary?.total_applications ?? 5;
  const anomalousApps = summary?.anomalous_applications ?? 0;
  const totalAnomalies = summary?.total_detected_anomalies ?? 0;
  const healthPct = summary?.system_health_percentage ?? 100;
  const recentIncidents = summary?.recent_incidents || [];

  // Terminal log stream state
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const now = new Date().toLocaleTimeString();
    if (anomalousApps > 0) {
      setLogs((prev) => [
        `[${now}] WARN: Anomaly detected on service - Reconstruction MSE exceeded threshold`,
        `[${now}] ALERT: Incident logged with severity flag`,
        ...prev.slice(0, 18),
      ]);
    } else {
      setLogs((prev) => [
        `[${now}] INFO: Collected metrics from ${totalApps} services. Model evaluation: Normal.`,
        ...prev.slice(0, 18),
      ]);
    }
  }, [metricsHistory?.length, anomalousApps]);

  // Format time series data for the multi-metric chart
  const chartData = (metricsHistory || []).slice(-30).map((m, idx) => ({
    time: m.timestamp
      ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : `T-${30 - idx}`,
    cpu: m.cpu_utilization,
    memory: m.memory_utilization,
    responseTime: m.response_time,
    isAnomaly: m.is_anomaly === 1,
    appName: m.app_name,
  }));

  return (
    <div className="space-y-6">
      {/* Alert banner if anomalies exist */}
      {anomalousApps > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-rose-800/80 bg-rose-950/40 p-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-white">
                {anomalousApps} Service{anomalousApps > 1 ? 's' : ''} Reporting Performance Anomalies
              </div>
              <div className="text-[11px] text-rose-300/80 mt-0.5">
                The autoencoder detected higher reconstruction errors than expected for current workload patterns.
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('incidents')}
            className="flex items-center gap-1.5 rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
          >
            <span>View Incident Log</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatCard
          title="Monitored Services"
          value={totalApps}
          subtitle="Active HTTP microservices"
          icon={Server}
        />
        <StatCard
          title="Healthy Services"
          value={healthyApps}
          subtitle={`${Math.round((healthyApps / Math.max(totalApps, 1)) * 100)}% within normal baseline`}
          icon={ShieldCheck}
          badgeText="Normal"
          badgeColor="emerald"
        />
        <StatCard
          title="Degraded Services"
          value={anomalousApps}
          subtitle={anomalousApps === 0 ? 'No issues detected' : 'Exceeding MSE threshold'}
          icon={AlertTriangle}
          badgeText={anomalousApps > 0 ? 'Action Needed' : 'Clear'}
          badgeColor={anomalousApps > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Total Detected"
          value={totalAnomalies}
          subtitle="Anomalies flagged"
          icon={Activity}
        />
        <StatCard
          title="Health Score"
          value={`${healthPct}%`}
          subtitle="Overall fleet uptime index"
          icon={Activity}
          badgeText={healthPct >= 90 ? 'Good' : 'Degraded'}
          badgeColor={healthPct >= 90 ? 'emerald' : 'amber'}
        />
      </div>

      {/* Center Row: Real-Time Telemetry Graph + Services Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Chart */}
        <div className="lg:col-span-2 rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-xs font-bold text-white tracking-tight flex items-center gap-2">
                <Activity className="h-4 w-4 text-sky-400" />
                Live Telemetry Trends
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                CPU, Memory, and Latency time series with red dots indicating autoencoder threshold breaches
              </p>
            </div>
            <button
              onClick={() => onNavigate('metrics')}
              className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
            >
              <span>All 7 Metrics</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="time" stroke="#4b5563" tick={{ fontSize: 10 }} />
                <YAxis stroke="#4b5563" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#374151',
                    borderRadius: '6px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="cpu"
                  name="CPU (%)"
                  stroke="#38bdf8"
                  strokeWidth={1.8}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="memory"
                  name="Memory (%)"
                  stroke="#a855f7"
                  strokeWidth={1.8}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="responseTime"
                  name="Latency (ms)"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (payload && payload.isAnomaly) {
                      return (
                        <circle
                          key={`dot-${cx}-${cy}`}
                          cx={cx}
                          cy={cy}
                          r={5}
                          fill="#ef4444"
                          stroke="#ffffff"
                          strokeWidth={1.5}
                        />
                      );
                    }
                    return null;
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Services Quick Grid */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold text-white tracking-tight flex items-center gap-2">
                <Server className="h-4 w-4 text-slate-400" />
                Services Status
              </h2>
              <button
                onClick={() => onNavigate('applications')}
                className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
              >
                <span>View Details</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded border border-slate-800/80 bg-slate-900/60 p-2.5 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-white block">{app.name}</span>
                      <span className="text-[10px] text-slate-400">{app.tier}</span>
                    </div>
                    <HealthBadge status={app.status} size="sm" />
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] pt-1.5 border-t border-slate-800 text-slate-400">
                    <div>
                      <span>CPU: </span>
                      <span className="font-mono text-sky-400 font-semibold">{app.current_cpu}%</span>
                    </div>
                    <div>
                      <span>Latency: </span>
                      <span className="font-mono text-amber-400 font-semibold">{app.current_response_time} ms</span>
                    </div>
                    <div>
                      <span>Score: </span>
                      <span
                        className={`font-mono font-semibold ${
                          app.current_score >= 65
                            ? 'text-rose-400'
                            : app.current_score >= 50
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {app.current_score}/100
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Terminal Log Console (Authentic Developer Feature) */}
      <div className="rounded-lg border border-slate-800 bg-[#090d16] p-4 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-slate-400">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-slate-400" />
            <span className="font-bold text-slate-300 text-[11px]">System Activity Log</span>
          </div>
          <span className="text-[10px] text-slate-500">Live background polling stream</span>
        </div>
        <div className="space-y-1 text-[11px] max-h-32 overflow-y-auto text-slate-300">
          {logs.map((log, index) => (
            <div
              key={index}
              className={
                log.includes('WARN') || log.includes('ALERT')
                  ? 'text-rose-400 font-semibold'
                  : 'text-slate-400'
              }
            >
              {log}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Incidents Table */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h2 className="text-xs font-bold text-white tracking-tight">Recent Incidents Log</h2>
          </div>
          <button
            onClick={() => onNavigate('incidents')}
            className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
          >
            <span>All Incidents</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {recentIncidents.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">
            <ShieldCheck className="mx-auto h-7 w-7 text-emerald-500 mb-1.5" />
            No active incidents. Services are running normally within learned bounds.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                  <th className="pb-2 font-medium">Incident ID</th>
                  <th className="pb-2 font-medium">Service</th>
                  <th className="pb-2 font-medium">Issue Summary</th>
                  <th className="pb-2 font-medium">Severity</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Time</th>
                  <th className="pb-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-850">
                    <td className="py-2.5 font-mono text-sky-400 font-semibold text-[11px]">{inc.id}</td>
                    <td className="py-2.5 font-medium text-white">{inc.app_name}</td>
                    <td className="py-2.5 text-slate-300 max-w-xs truncate text-[11px]">{inc.title}</td>
                    <td className="py-2.5">
                      <HealthBadge status={inc.severity} size="sm" />
                    </td>
                    <td className="py-2.5">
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
                    <td className="py-2.5 text-slate-400 text-[11px]">
                      {new Date(inc.detected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => onSelectIncident(inc)}
                        className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 border border-slate-700 hover:bg-slate-700"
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
