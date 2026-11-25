import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  Activity,
  Filter,
  Flame,
  Clock,
  Layers,
  Cpu,
  HardDrive,
  Wifi,
  AlertOctagon,
  RefreshCw,
} from 'lucide-react';
import HealthBadge from '../components/HealthBadge';

export default function PerformanceMetrics({
  metricsHistory = [],
  applications = [],
  selectedAppId = 'all',
  onSelectApp,
  threshold = 0.44,
}) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'compute', 'network', 'storage'

  // Filter metrics by application if requested
  const filteredMetrics = selectedAppId === 'all'
    ? metricsHistory
    : metricsHistory.filter((m) => m.app_id === selectedAppId);

  // Prepare chart series data
  const data = filteredMetrics.slice(-50).map((m, i) => ({
    time: m.timestamp
      ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : `T-${50 - i}`,
    cpu: m.cpu_utilization,
    memory: m.memory_utilization,
    responseTime: m.response_time,
    errorRate: m.error_rate,
    networkLatency: m.network_latency,
    requestRate: m.request_rate,
    diskIo: m.disk_io,
    isAnomaly: m.is_anomaly === 1,
    anomalyScore: m.anomaly_score,
    mse: m.mse,
    app: m.app_name,
  }));

  const anomalyPointsCount = data.filter((d) => d.isAnomaly).length;

  // Custom Dot renderer that highlights anomalous observations with red markers
  const renderAnomalyDot = (color) => (props) => {
    const { cx, cy, payload } = props;
    if (payload && payload.isAnomaly) {
      return (
        <circle
          key={`anomaly-${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={5}
          fill="#ef4444"
          stroke="#ffffff"
          strokeWidth={1.5}
        />
      );
    }
    return <circle cx={cx} cy={cy} r={2} fill={color} opacity={0.6} />;
  };

  return (
    <div className="space-y-5">
      {/* Top Filter and Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Activity className="h-4 w-4 text-sky-400" />
            Live Metric Charts (7 Telemetry Parameters)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Time-series telemetry. Red markers identify observations exceeding the Autoencoder reconstruction threshold (MSE &gt; {Number(threshold).toFixed(3)}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Application Selector */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded px-2.5 py-1">
            <Filter className="h-3 w-3 text-slate-400" />
            <select
              value={selectedAppId}
              onChange={(e) => onSelectApp(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">All Services (Combined)</option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name}
                </option>
              ))}
            </select>
          </div>

          {/* Anomaly Counter Badge */}
          <div className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs">
            <span className="text-slate-400 text-[11px]">Flagged Anomalies:</span>
            <span
              className={`font-bold font-mono text-xs ${
                anomalyPointsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {anomalyPointsCount} / {data.length}
            </span>
          </div>
        </div>
      </div>

      {/* Grid of Dedicated Metric Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. CPU Utilization (%) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-bold text-white">CPU Utilization (%)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Normal: 15% - 60%</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <ReferenceLine y={80} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: 'Warning', fill: '#f43f5e', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="cpu"
                  name="CPU (%)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={renderAnomalyDot('#38bdf8')}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Memory Utilization (%) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Memory Utilization (%)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Normal: 30% - 70%</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <ReferenceLine y={85} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: 'Warning', fill: '#f43f5e', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="memory"
                  name="Memory (%)"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={renderAnomalyDot('#a855f7')}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Response Time (ms) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Response Time (ms)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Normal: 35ms - 220ms</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Line
                  type="monotone"
                  dataKey="responseTime"
                  name="Response Time (ms)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={renderAnomalyDot('#f59e0b')}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Error Rate (%) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-rose-400" />
              <h3 className="text-sm font-bold text-white">HTTP Error Rate (%)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Normal: &lt; 1.0%</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <ReferenceLine y={2.0} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: 'SLA Limit (2%)', fill: '#f43f5e', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="errorRate"
                  name="Error Rate (%)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={renderAnomalyDot('#ef4444')}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Network Latency (ms) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">Network Transit Latency (ms)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Normal: 5ms - 35ms</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Line
                  type="monotone"
                  dataKey="networkLatency"
                  name="Latency (ms)"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={renderAnomalyDot('#6366f1')}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Disk I/O (MB/s) & Request Rate (req/s) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-pink-400" />
              <h3 className="text-sm font-bold text-white">Disk I/O (MB/s) &amp; Throughput (req/s)</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">Storage &amp; Traffic</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="diskIo"
                  name="Disk I/O (MB/s)"
                  stroke="#ec4899"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="requestRate"
                  name="Request Rate (req/s)"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
