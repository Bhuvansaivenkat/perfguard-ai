import React, { useState, useEffect } from 'react';
import {
  Activity,
  Sliders,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import HealthBadge from '../components/HealthBadge';
import { api } from '../api/client';

export default function AnomalyDetection({
  latestMetric,
  modelStatus,
  threshold = 0.44,
}) {
  const [sandboxInputs, setSandboxInputs] = useState({
    cpu_utilization: 32.5,
    memory_utilization: 48.0,
    response_time: 75.0,
    request_rate: 260.0,
    error_rate: 0.15,
    network_latency: 14.0,
    disk_io: 24.0,
    app_name: 'Payment Gateway',
  });

  const [sandboxResult, setSandboxResult] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const evaluateSandbox = async (inputs) => {
    setIsEvaluating(true);
    try {
      const res = await api.predictMetrics(inputs || sandboxInputs);
      setSandboxResult(res);
    } catch (e) {
      console.error('Error evaluating metrics:', e);
    } finally {
      setIsEvaluating(false);
    }
  };

  useEffect(() => {
    evaluateSandbox(sandboxInputs);
  }, []);

  const loadPreset = (presetName) => {
    let preset = {};
    if (presetName === 'normal') {
      preset = {
        cpu_utilization: 32.0,
        memory_utilization: 45.0,
        response_time: 72.0,
        request_rate: 280.0,
        error_rate: 0.08,
        network_latency: 12.0,
        disk_io: 22.0,
        app_name: 'Payment Gateway',
      };
    } else if (presetName === 'cpu_spike') {
      preset = {
        cpu_utilization: 94.5,
        memory_utilization: 62.0,
        response_time: 2650.0,
        request_rate: 720.0,
        error_rate: 6.8,
        network_latency: 18.0,
        disk_io: 45.0,
        app_name: 'Payment Gateway',
      };
    } else if (presetName === 'memory_leak') {
      preset = {
        cpu_utilization: 78.0,
        memory_utilization: 98.4,
        response_time: 1450.0,
        request_rate: 310.0,
        error_rate: 1.2,
        network_latency: 20.0,
        disk_io: 340.0,
        app_name: 'Authentication Service',
      };
    } else if (presetName === 'error_storm') {
      preset = {
        cpu_utilization: 42.0,
        memory_utilization: 52.0,
        response_time: 3200.0,
        request_rate: 190.0,
        error_rate: 44.5,
        network_latency: 28.0,
        disk_io: 26.0,
        app_name: 'E-Commerce API',
      };
    } else if (presetName === 'network_choke') {
      preset = {
        cpu_utilization: 28.0,
        memory_utilization: 42.0,
        response_time: 1850.0,
        request_rate: 220.0,
        error_rate: 2.1,
        network_latency: 380.0,
        disk_io: 18.0,
        app_name: 'Database Service',
      };
    }
    setSandboxInputs(preset);
    evaluateSandbox(preset);
  };

  const pred = sandboxResult?.prediction;
  const expl = sandboxResult?.explanation;
  const topContributors = pred?.top_contributors || [];

  const contributionData = topContributors.map((c) => ({
    name: c.name,
    contribution: c.contribution_pct,
    actual: c.actual,
    expected: c.expected,
    unit: c.unit,
  }));

  const anomalyScore = pred?.anomaly_score ?? 0;
  const isAnomaly = pred?.is_anomaly ?? false;
  const severity = pred?.severity ?? 'Normal';
  const mse = pred?.mse ?? 0;
  const activeThreshold = pred?.threshold ?? threshold;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Activity className="h-4 w-4 text-sky-400" />
            Autoencoder Anomaly Detector
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Evaluates multi-metric vectors using reconstruction error (MSE). Observations exceeding the 95th percentile threshold are flagged as anomalies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Cutoff:</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 text-xs font-mono font-semibold">
            {modelStatus?.threshold_percentile ?? 95}th Percentile (MSE: {Number(activeThreshold).toFixed(4)})
          </span>
        </div>
      </div>

      {/* Score, Threshold & Feature Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Anomaly Score Card */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Anomaly Score
              </span>
              <HealthBadge status={severity} size="sm" />
            </div>

            <div className="mt-3 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center h-32 w-32">
                <svg className="h-full w-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#1f2937"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke={
                      anomalyScore >= 80
                        ? '#ef4444'
                        : anomalyScore >= 65
                        ? '#f97316'
                        : anomalyScore >= 50
                        ? '#f59e0b'
                        : '#10b981'
                    }
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * anomalyScore) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-500 ease-out"
                  />
                </svg>

                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold text-white tracking-tight font-mono">
                    {anomalyScore}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    / 100
                  </span>
                </div>
              </div>

              <div className="mt-2 text-center">
                <span
                  className={`text-xs font-bold ${
                    isAnomaly ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {isAnomaly ? 'ANOMALOUS OBSERVATION' : 'NORMAL BEHAVIOR'}
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Reconstruction MSE: <span className="font-mono text-slate-200 font-semibold">{Number(mse).toFixed(4)}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-800 text-[11px] text-slate-400 flex justify-between">
            <span>Threshold Cutoff:</span>
            <span className="font-mono text-slate-300 font-semibold">{Number(activeThreshold).toFixed(4)}</span>
          </div>
        </div>

        {/* Feature Attribution Bar Chart */}
        <div className="lg:col-span-2 rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold text-white">
                Reconstruction Error by Metric (%)
              </h3>
              <p className="text-[11px] text-slate-400">
                Shows which metrics contributed most to the autoencoder's reconstruction error
              </p>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={contributionData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} unit="%" />
                <YAxis dataKey="name" type="category" stroke="#64748b" tick={{ fontSize: 10 }} width={110} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#374151', borderRadius: '6px', fontSize: '11px' }}
                  formatter={(val, name, item) => [
                    `${val}% (Actual: ${item.payload.actual} vs Expected: ~${item.payload.expected} ${item.payload.unit})`,
                    'Attribution',
                  ]}
                />
                <Bar dataKey="contribution" radius={[0, 3, 3, 0]}>
                  {contributionData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.contribution > 40
                          ? '#ef4444'
                          : entry.contribution > 20
                          ? '#f59e0b'
                          : '#0284c7'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Diagnostic Notes Card */}
      {expl && (
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <AlertCircle className="h-4 w-4 text-sky-400" />
            <span>Diagnostic Summary: {expl.title}</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed font-normal">
            {expl.explanation}
          </p>

          {expl.probable_root_causes && expl.probable_root_causes.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Possible Root Causes
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {expl.probable_root_causes.map((rc, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded border border-slate-800 bg-slate-900/80 text-xs flex justify-between items-center"
                  >
                    <span className="text-slate-300 text-[11px]">{rc.cause}</span>
                    <span className="ml-2 font-mono font-semibold text-sky-400 shrink-0 text-[11px]">{rc.likelihood}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Metric Testing Sandbox */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Sliders className="h-4 w-4 text-slate-400" />
              Interactive Telemetry Sandbox
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Adjust sliders or choose a test scenario to evaluate real-time neural network predictions.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Scenarios:</span>
            <button
              onClick={() => loadPreset('normal')}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-emerald-400 border border-slate-700 transition-colors"
            >
              Normal Load
            </button>
            <button
              onClick={() => loadPreset('cpu_spike')}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-rose-400 border border-slate-700 transition-colors"
            >
              CPU Spike
            </button>
            <button
              onClick={() => loadPreset('memory_leak')}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-purple-400 border border-slate-700 transition-colors"
            >
              Memory Leak
            </button>
            <button
              onClick={() => loadPreset('error_storm')}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-400 border border-slate-700 transition-colors"
            >
              Error Storm
            </button>
            <button
              onClick={() => loadPreset('network_choke')}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-400 border border-slate-700 transition-colors"
            >
              Network Lag
            </button>
          </div>
        </div>

        {/* Sliders Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* CPU */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">CPU Usage</span>
              <span className="font-mono text-sky-400 font-bold">{sandboxInputs.cpu_utilization}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="0.5"
              value={sandboxInputs.cpu_utilization}
              onChange={(e) => {
                const next = { ...sandboxInputs, cpu_utilization: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Memory */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Memory Usage</span>
              <span className="font-mono text-purple-400 font-bold">{sandboxInputs.memory_utilization}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="0.5"
              value={sandboxInputs.memory_utilization}
              onChange={(e) => {
                const next = { ...sandboxInputs, memory_utilization: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-purple-500 cursor-pointer"
            />
          </div>

          {/* Response Time */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Response Time</span>
              <span className="font-mono text-amber-400 font-bold">{sandboxInputs.response_time} ms</span>
            </div>
            <input
              type="range"
              min="10"
              max="5000"
              step="10"
              value={sandboxInputs.response_time}
              onChange={(e) => {
                const next = { ...sandboxInputs, response_time: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Error Rate */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Error Rate</span>
              <span className="font-mono text-rose-400 font-bold">{sandboxInputs.error_rate}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="0.1"
              value={sandboxInputs.error_rate}
              onChange={(e) => {
                const next = { ...sandboxInputs, error_rate: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Request Rate */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Request Rate</span>
              <span className="font-mono text-emerald-400 font-bold">{sandboxInputs.request_rate} rps</span>
            </div>
            <input
              type="range"
              min="10"
              max="1500"
              step="10"
              value={sandboxInputs.request_rate}
              onChange={(e) => {
                const next = { ...sandboxInputs, request_rate: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Network Latency */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Network Latency</span>
              <span className="font-mono text-sky-400 font-bold">{sandboxInputs.network_latency} ms</span>
            </div>
            <input
              type="range"
              min="1"
              max="500"
              step="1"
              value={sandboxInputs.network_latency}
              onChange={(e) => {
                const next = { ...sandboxInputs, network_latency: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Disk I/O */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60">
            <div className="flex justify-between mb-1">
              <span className="text-slate-300 font-medium">Disk I/O</span>
              <span className="font-mono text-pink-400 font-bold">{sandboxInputs.disk_io} MB/s</span>
            </div>
            <input
              type="range"
              min="1"
              max="500"
              step="1"
              value={sandboxInputs.disk_io}
              onChange={(e) => {
                const next = { ...sandboxInputs, disk_io: parseFloat(e.target.value) };
                setSandboxInputs(next);
                evaluateSandbox(next);
              }}
              className="w-full accent-pink-500 cursor-pointer"
            />
          </div>

          {/* Re-Evaluate button */}
          <div className="p-2.5 rounded border border-slate-800 bg-slate-900/60 flex flex-col justify-center">
            <button
              onClick={() => evaluateSandbox(sandboxInputs)}
              disabled={isEvaluating}
              className="w-full py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors"
            >
              {isEvaluating ? 'Evaluating...' : 'Re-Evaluate Input'}
            </button>
          </div>
        </div>

        {/* Reconstructed Values Comparison Table */}
        <div className="mt-4 overflow-x-auto pt-3 border-t border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                <th className="pb-2 font-medium">Metric Name</th>
                <th className="pb-2 font-medium">Input Value</th>
                <th className="pb-2 font-medium">Model Expected Baseline</th>
                <th className="pb-2 font-medium">Delta</th>
                <th className="pb-2 font-medium">Error Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {topContributors.map((c) => (
                <tr key={c.metric} className="hover:bg-slate-850">
                  <td className="py-2 font-sans font-medium text-white">{c.name}</td>
                  <td className="py-2 text-slate-200">
                    {c.actual} {c.unit}
                  </td>
                  <td className="py-2 text-slate-400">
                    ~{c.expected} {c.unit}
                  </td>
                  <td className="py-2">
                    <span className={c.deviation > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                      {c.deviation > 0 ? `+${c.deviation}` : c.deviation} {c.unit}
                    </span>
                  </td>
                  <td className="py-2 font-bold text-slate-200">
                    {c.contribution_pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
