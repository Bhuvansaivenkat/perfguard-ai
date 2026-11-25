/**
 * Centralized API Client for PerfGuard AI Backend.
 */

const API_BASE = '/api';

async function handleResponse(response) {
  if (!response.ok) {
    let errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const data = await response.json();
      if (data && data.detail) {
        errorMsg = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch (e) {
      // ignore
    }
    throw new Error(errorMsg);
  }
  return response.json();
}

export const api = {
  // Dashboard & Overview
  getDashboardSummary: () => fetch(`${API_BASE}/dashboard/summary`).then(handleResponse),
  getApplications: () => fetch(`${API_BASE}/applications`).then(handleResponse),
  getMetricsConfig: () => fetch(`${API_BASE}/metrics-config`).then(handleResponse),

  // Metrics Time-Series
  getRecentMetrics: (appId = 'all', limit = 60) =>
    fetch(`${API_BASE}/metrics/recent?app_id=${encodeURIComponent(appId)}&limit=${limit}`).then(handleResponse),

  // Anomaly Model & Inference
  predictMetrics: (payload) =>
    fetch(`${API_BASE}/model/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handleResponse),

  getModelStatus: () => fetch(`${API_BASE}/model/status`).then(handleResponse),

  trainModel: (payload) =>
    fetch(`${API_BASE}/model/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handleResponse),

  // Incidents
  getIncidents: (severity = 'ALL', status = 'ALL', appId = 'all', limit = 100) =>
    fetch(
      `${API_BASE}/incidents?severity=${encodeURIComponent(severity)}&status=${encodeURIComponent(status)}&app_id=${encodeURIComponent(appId)}&limit=${limit}`
    ).then(handleResponse),

  updateIncidentStatus: (incidentId, status) =>
    fetch(`${API_BASE}/incidents/${encodeURIComponent(incidentId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).then(handleResponse),

  getIncidentsCsvExportUrl: () => `${API_BASE}/incidents/export/csv`,

  // Datasets
  getDatasets: () => fetch(`${API_BASE}/datasets`).then(handleResponse),

  previewDataset: (datasetId) =>
    fetch(`${API_BASE}/datasets/${encodeURIComponent(datasetId)}/preview`).then(handleResponse),

  uploadDataset: (file, description) => {
    const formData = new FormData();
    formData.append('file', file);
    if (description) formData.append('description', description);
    return fetch(`${API_BASE}/datasets/upload`, {
      method: 'POST',
      body: formData,
    }).then(handleResponse);
  },

  // Live Simulator Controls
  startMonitoring: () => fetch(`${API_BASE}/monitoring/start`, { method: 'POST' }).then(handleResponse),
  stopMonitoring: () => fetch(`${API_BASE}/monitoring/stop`, { method: 'POST' }).then(handleResponse),
  getMonitoringStatus: () => fetch(`${API_BASE}/monitoring/status`).then(handleResponse),
  setMonitoringConfig: (intervalSeconds) =>
    fetch(`${API_BASE}/monitoring/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interval_seconds: intervalSeconds }),
    }).then(handleResponse),

  injectAnomaly: (appId, archetype) =>
    fetch(`${API_BASE}/monitoring/inject-anomaly`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_id: appId, archetype }),
    }).then(handleResponse),
};
