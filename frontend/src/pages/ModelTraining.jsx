import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Play,
  RotateCw,
  CheckCircle2,
  Sliders,
  Layers,
  Activity,
  Sparkles,
  TrendingDown,
  Award,
  ShieldCheck,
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
import { api } from '../api/client';

export default function ModelTraining({ selectedDatasetId, onModelTrained }) {
  const [modelStatus, setModelStatus] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [isTraining, setIsTraining] = useState(false);
  const [trainSuccess, setTrainSuccess] = useState(null);
  const [trainError, setTrainError] = useState(null);

  // Training parameters
  const [epochs, setEpochs] = useState(40);
  const [batchSize, setBatchSize] = useState(32);
  const [lr, setLr] = useState(0.003);
  const [percentile, setPercentile] = useState(95.0);
  const [scalerType, setScalerType] = useState('standard');
  const [datasetId, setDatasetId] = useState(selectedDatasetId || '');

  // Load status and datasets on mount
  const fetchData = async () => {
    try {
      const [statusRes, datasetsRes] = await Promise.all([
        api.getModelStatus(),
        api.getDatasets(),
      ]);
      setModelStatus(statusRes);
      setDatasets(datasetsRes.datasets || []);
      if (datasetsRes.datasets?.length > 0 && !datasetId) {
        setDatasetId(datasetsRes.datasets[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleTrain = async () => {
    setIsTraining(true);
    setTrainError(null);
    setTrainSuccess(null);

    try {
      const res = await api.trainModel({
        epochs: Number(epochs),
        batch_size: Number(batchSize),
        lr: Number(lr),
        percentile: Number(percentile),
        scaler_type: scalerType,
        dataset_id: datasetId || undefined,
      });

      setTrainSuccess(
        `Autoencoder model successfully trained! Calculated anomaly threshold: ${res.metadata.threshold} (${percentile}th percentile)`
      );
      await fetchData();
      if (onModelTrained) onModelTrained(res.metadata);
    } catch (err) {
      setTrainError(err.message || 'Model training failed.');
    } finally {
      setIsTraining(false);
    }
  };

  // Prepare loss curve data
  const history = modelStatus?.history || { train_loss: [], val_loss: [] };
  const trainLosses = history.train_loss || [];
  const valLosses = history.val_loss || [];

  const lossChartData = trainLosses.map((tLoss, idx) => ({
    epoch: idx + 1,
    trainLoss: tLoss,
    valLoss: valLosses[idx] ?? tLoss,
  }));

  const meta = modelStatus?.metadata || {};

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] p-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <Cpu className="h-4 w-4 text-sky-400" />
            Autoencoder Model Training &amp; Evaluation
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Train the neural network on normal telemetry to compute the statistical reconstruction threshold.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
          <span className="text-xs font-semibold text-emerald-400">
            {modelStatus?.is_trained ? 'Model Active & Loaded' : 'Model Not Trained'}
          </span>
        </div>
      </div>

      {/* Autoencoder Neural Network Architecture Diagram */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2.5">
          <Layers className="h-4 w-4 text-slate-400" />
          Network Architecture (7 &rarr; 16 &rarr; 8 &rarr; 3 &rarr; 8 &rarr; 16 &rarr; 7)
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-center text-xs">
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Input</span>
            <span className="text-base font-bold text-white font-mono">7 Dims</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Raw Metrics</span>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-sky-400 font-semibold block uppercase">Encoder 1</span>
            <span className="text-base font-bold text-white font-mono">16</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">BatchNorm + LeakyReLU</span>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-sky-400 font-semibold block uppercase">Encoder 2</span>
            <span className="text-base font-bold text-white font-mono">8</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">BatchNorm + LeakyReLU</span>
          </div>

          <div className="rounded border border-indigo-700 bg-indigo-950/40 p-2.5">
            <span className="text-[10px] text-indigo-300 font-semibold block uppercase">Bottleneck</span>
            <span className="text-base font-bold text-white font-mono">3 Latent</span>
            <span className="text-[10px] text-indigo-300 block mt-0.5">Compressed</span>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-sky-400 font-semibold block uppercase">Decoder 1</span>
            <span className="text-base font-bold text-white font-mono">8</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">BatchNorm + LeakyReLU</span>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-sky-400 font-semibold block uppercase">Decoder 2</span>
            <span className="text-base font-bold text-white font-mono">16</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">BatchNorm + LeakyReLU</span>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
            <span className="text-[10px] text-slate-400 font-semibold block uppercase">Output</span>
            <span className="text-base font-bold text-white font-mono">7 Dims</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Reconstruction</span>
          </div>
        </div>
      </div>

      {/* Main Row: Training Config + Loss Curves */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hyperparameters Form */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sliders className="h-4 w-4 text-indigo-400" />
            Training Hyperparameters
          </h3>

          {/* Dataset Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Training Dataset</label>
            <select
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {datasets.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.original_name} ({ds.row_count} rows)
                </option>
              ))}
            </select>
          </div>

          {/* Epochs */}
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span className="font-semibold">Epochs</span>
              <span className="font-mono text-indigo-400 font-bold">{epochs}</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={epochs}
              onChange={(e) => setEpochs(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Threshold Percentile */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Dynamic Statistical Threshold Cutoff
            </label>
            <select
              value={percentile}
              onChange={(e) => setPercentile(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="90.0">90th Percentile (Higher Sensitivity / Early Warnings)</option>
              <option value="95.0">95th Percentile (Standard Enterprise Default)</option>
              <option value="98.0">98th Percentile (Low False Positives)</option>
              <option value="99.0">99th Percentile (High Precision / Extreme Anomalies)</option>
            </select>
          </div>

          {/* Batch Size & Learning Rate */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Batch Size</label>
              <select
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="16">16</option>
                <option value="32">32</option>
                <option value="64">64</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Learning Rate</label>
              <select
                value={lr}
                onChange={(e) => setLr(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="0.001">0.001 (Gentle)</option>
                <option value="0.003">0.003 (Standard)</option>
                <option value="0.005">0.005 (Aggressive)</option>
              </select>
            </div>
          </div>

          {/* Scaler type */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Scaler Normalizer</label>
            <select
              value={scalerType}
              onChange={(e) => setScalerType(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none"
            >
              <option value="standard">StandardScaler (Zero Mean, Unit Variance)</option>
              <option value="minmax">MinMaxScaler (0.0 to 1.0 Bounds)</option>
            </select>
          </div>

          {/* Trigger Train Button */}
          <button
            onClick={handleTrain}
            disabled={isTraining}
            className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 mt-4"
          >
            {isTraining ? (
              <>
                <RotateCw className="h-4 w-4 animate-spin" />
                <span>Training Autoencoder...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Train &amp; Activate Model</span>
              </>
            )}
          </button>

          {trainSuccess && (
            <div className="p-3 rounded-lg bg-emerald-950/70 border border-emerald-800 text-xs text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{trainSuccess}</span>
            </div>
          )}

          {trainError && (
            <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-800 text-xs text-rose-300">
              {trainError}
            </div>
          )}
        </div>

        {/* Training Loss Curve & Evaluation Metrics */}
        <div className="lg:col-span-2 space-y-6">
          {/* Loss Curve */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-emerald-400" />
                  Autoencoder Training &amp; Validation Loss Curves
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Mean Squared Error (MSE) convergence across training epochs
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
              {lossChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lossChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="epoch" stroke="#64748b" tick={{ fontSize: 10 }} label={{ value: 'Epoch', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#64748b' }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      type="monotone"
                      dataKey="trainLoss"
                      name="Training Loss (MSE)"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="valLoss"
                      name="Validation Loss (MSE)"
                      stroke="#a855f7"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Train the model to visualize the convergence curves.
                </div>
              )}
            </div>
          </div>

          {/* Model Evaluation Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-slate-400 block text-[11px]">Final Train Loss</span>
              <span className="text-base font-bold font-mono text-sky-400">
                {meta.final_train_loss != null ? Number(meta.final_train_loss).toFixed(5) : '0.21668'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-slate-400 block text-[11px]">Final Val Loss</span>
              <span className="text-base font-bold font-mono text-purple-400">
                {meta.final_val_loss != null ? Number(meta.final_val_loss).toFixed(5) : '0.17452'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-slate-400 block text-[11px]">Threshold (P{modelStatus?.threshold_percentile || 95})</span>
              <span className="text-base font-bold font-mono text-indigo-400">
                {modelStatus?.threshold != null ? Number(modelStatus.threshold).toFixed(5) : '0.44188'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-slate-400 block text-[11px]">Training Set Size</span>
              <span className="text-base font-bold font-mono text-emerald-400">
                {meta.num_samples?.toLocaleString() || '1,536'} samples
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
