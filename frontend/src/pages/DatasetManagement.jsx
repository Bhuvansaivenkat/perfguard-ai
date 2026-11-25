import React, { useState, useEffect } from 'react';
import {
  Database,
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Cpu,
  BarChart2,
  RefreshCw,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';

export default function DatasetManagement({ onNavigateToTraining }) {
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Load datasets on mount
  const loadDatasets = async () => {
    setIsLoading(true);
    try {
      const res = await api.getDatasets();
      setDatasets(res.datasets || []);
      if (res.datasets && res.datasets.length > 0 && !selectedDatasetId) {
        setSelectedDatasetId(res.datasets[0].id);
        loadPreview(res.datasets[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPreview = async (datasetId) => {
    try {
      const res = await api.previewDataset(datasetId);
      setPreviewData(res);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDatasets();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await api.uploadDataset(file, 'Custom uploaded telemetry dataset');
      setUploadSuccess(`Successfully uploaded ${file.name} (${res.row_count} rows validated)`);
      await loadDatasets();
      setSelectedDatasetId(res.dataset_id);
      await loadPreview(res.dataset_id);
    } catch (err) {
      setUploadError(err.message || 'Failed to upload dataset');
    } finally {
      setIsUploading(false);
    }
  };

  const stats = previewData?.statistics || {};
  const previewRows = previewData?.preview_rows || [];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-400" />
            Dataset Management &amp; Preprocessing
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Validate CSV datasets across the 7 required metric columns and inspect statistical distributions.
          </p>
        </div>

        {selectedDatasetId && (
          <button
            onClick={() => onNavigateToTraining(selectedDatasetId)}
            className="flex items-center gap-1.5 rounded bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors shrink-0"
          >
            <Cpu className="h-4 w-4" />
            <span>Use in Model Training</span>
          </button>
        )}
      </div>

      {/* Upload Zone & Dataset Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Upload Box */}
        <div className="rounded-lg border border-dashed border-slate-700 bg-[#111827] p-5 text-center flex flex-col items-center justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-800 text-slate-400 mb-2.5">
            <UploadCloud className="h-5 w-5" />
          </div>
          <h3 className="text-xs font-bold text-white">Upload New Telemetry CSV</h3>
          <p className="mt-1 text-[11px] text-slate-400 max-w-xs">
            Requires 7 metrics: CPU, Memory, Response Time, Request Rate, Error Rate, Network Latency, and Disk I/O.
          </p>

          <label className="mt-3.5 cursor-pointer rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors inline-block">
            {isUploading ? 'Validating CSV...' : 'Choose CSV File'}
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
          </label>

          {uploadSuccess && (
            <div className="mt-3 text-xs text-emerald-400 font-medium flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}

          {uploadError && (
            <div className="mt-3 text-xs text-rose-400 font-medium flex items-center gap-1.5 text-left">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Existing Datasets List */}
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="h-4 w-4 text-purple-400" />
              Available Datasets in Registry
            </h3>
            <span className="text-xs text-slate-400">{datasets.length} registered files</span>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto">
            {datasets.map((ds) => {
              const isSelected = selectedDatasetId === ds.id;
              return (
                <div
                  key={ds.id}
                  onClick={() => {
                    setSelectedDatasetId(ds.id);
                    loadPreview(ds.id);
                  }}
                  className={`cursor-pointer rounded-lg border p-3 transition-all flex items-center justify-between ${
                    isSelected
                      ? 'border-indigo-500/70 bg-indigo-950/30'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <FileText
                      className={`h-5 w-5 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`}
                    />
                    <div>
                      <div className="text-xs font-bold text-white">{ds.original_name}</div>
                      <div className="text-[11px] text-slate-400">{ds.description}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-indigo-300">
                      {ds.row_count.toLocaleString()} samples
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {new Date(ds.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dataset Metric Statistics */}
      {previewData && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-sky-400" />
                Descriptive Statistical Distribution (7 Metrics)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically imputed, bounded, and ready for StandardScaler / MinMaxScaler transformations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(stats).map(([metricKey, m]) => (
              <div
                key={metricKey}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
              >
                <div className="font-semibold text-white capitalize mb-2 border-b border-slate-800/80 pb-1.5 flex justify-between">
                  <span>{metricKey.replace('_', ' ')}</span>
                  <span className="font-mono text-indigo-400 font-bold">μ: {m.mean}</span>
                </div>
                <div className="grid grid-cols-2 gap-y-1 text-slate-400 text-[11px]">
                  <span>Std Dev (σ):</span>
                  <span className="text-slate-200 text-right font-mono">{m.std}</span>
                  <span>Min Value:</span>
                  <span className="text-slate-200 text-right font-mono">{m.min}</span>
                  <span>Median (P50):</span>
                  <span className="text-slate-200 text-right font-mono">{m.median}</span>
                  <span>Max Value:</span>
                  <span className="text-slate-200 text-right font-mono">{m.max}</span>
                  <span>Missing Count:</span>
                  <span className="text-emerald-400 text-right font-mono">{m.null_count} (0%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dataset Preview Table */}
      {previewRows.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden backdrop-blur-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Dataset Records Preview (First 30 Samples)</h3>
            <span className="text-xs text-slate-400 font-mono">
              Total {previewData.total_rows?.toLocaleString()} rows
            </span>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/80 text-slate-400">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">CPU (%)</th>
                  <th className="py-2.5 px-3">Memory (%)</th>
                  <th className="py-2.5 px-3">Resp Time (ms)</th>
                  <th className="py-2.5 px-3">Req Rate</th>
                  <th className="py-2.5 px-3">Error Rate (%)</th>
                  <th className="py-2.5 px-3">Net Latency</th>
                  <th className="py-2.5 px-3">Disk I/O</th>
                  <th className="py-2.5 px-3">Ground Truth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="py-2 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 text-slate-400">{row.timestamp || `T+${idx}`}</td>
                    <td className="py-2 px-3 text-sky-400">{row.cpu_utilization}</td>
                    <td className="py-2 px-3 text-purple-400">{row.memory_utilization}</td>
                    <td className="py-2 px-3 text-amber-400">{row.response_time}</td>
                    <td className="py-2 px-3 text-emerald-400">{row.request_rate}</td>
                    <td className="py-2 px-3 text-rose-400">{row.error_rate}</td>
                    <td className="py-2 px-3 text-indigo-400">{row.network_latency}</td>
                    <td className="py-2 px-3 text-pink-400">{row.disk_io}</td>
                    <td className="py-2 px-3">
                      {row.is_anomaly === 1 ? (
                        <span className="text-rose-400 font-bold bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800 text-[10px]">
                          Anomaly
                        </span>
                      ) : (
                        <span className="text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800 text-[10px]">
                          Normal
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
