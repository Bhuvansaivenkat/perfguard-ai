import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ToastContainer from './components/ToastContainer';
import IncidentDetailModal from './components/IncidentDetailModal';

// Pages
import Overview from './pages/Overview';
import Applications from './pages/Applications';
import PerformanceMetrics from './pages/PerformanceMetrics';
import AnomalyDetection from './pages/AnomalyDetection';
import Incidents from './pages/Incidents';
import DatasetManagement from './pages/DatasetManagement';
import ModelTraining from './pages/ModelTraining';
import Settings from './pages/Settings';

import { api } from './api/client';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [metricsHistory, setMetricsHistory] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [modelStatus, setModelStatus] = useState(null);

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [selectedAppIdForMetrics, setSelectedAppIdForMetrics] = useState('all');
  const [selectedDatasetIdForTraining, setSelectedDatasetIdForTraining] = useState(null);

  const [toasts, setToasts] = useState([]);
  const previousIncidentIdsRef = useRef(new Set());

  // Add toast helper
  const addToast = (title, message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Poll backend telemetry and state
  const pollData = async () => {
    try {
      const [sumRes, appsRes, metricsRes, incRes, statusRes] = await Promise.all([
        api.getDashboardSummary().catch(() => null),
        api.getApplications().catch(() => ({ applications: [] })),
        api.getRecentMetrics(selectedAppIdForMetrics, 60).catch(() => ({ metrics: [] })),
        api.getIncidents('ALL', 'ALL', 'all', 100).catch(() => ({ incidents: [] })),
        api.getMonitoringStatus().catch(() => null),
      ]);

      if (sumRes) {
        setSummary(sumRes);
        if (typeof sumRes.monitoring_active === 'boolean') {
          setIsMonitoring(sumRes.monitoring_active);
        }
      }

      if (appsRes?.applications) {
        setApplications(appsRes.applications);
      }

      if (metricsRes?.metrics) {
        setMetricsHistory(metricsRes.metrics);
      }

      if (incRes?.incidents) {
        setIncidents(incRes.incidents);

        // Detect newly arrived Critical or High incidents to display toast alert
        incRes.incidents.forEach((inc) => {
          if (!previousIncidentIdsRef.current.has(inc.id)) {
            previousIncidentIdsRef.current.add(inc.id);
            if (inc.status === 'ACTIVE' && (inc.severity === 'Critical' || inc.severity === 'High')) {
              addToast(
                `🚨 ${inc.severity.toUpperCase()} ANOMALY: ${inc.app_name}`,
                inc.title,
                'critical'
              );
            }
          }
        });
      }
    } catch (err) {
      console.error('Polling error:', err);
    }
  };

  useEffect(() => {
    // Initial fetch
    pollData();
    api.getModelStatus().then(setModelStatus).catch(console.error);

    // Polling interval (every 2.5 seconds)
    const interval = setInterval(pollData, 2500);
    return () => clearInterval(interval);
  }, [selectedAppIdForMetrics]);

  // Handlers
  const handleToggleMonitoring = async () => {
    try {
      if (isMonitoring) {
        await api.stopMonitoring();
        setIsMonitoring(false);
        addToast('Telemetry Paused', 'Background metric generation has stopped.', 'info');
      } else {
        await api.startMonitoring();
        setIsMonitoring(true);
        addToast('Streaming Resumed', 'Live telemetry stream and Autoencoder evaluation active.', 'success');
      }
      pollData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleInjectAnomaly = async (appId, archetype) => {
    try {
      await api.injectAnomaly(appId, archetype);
      const app = applications.find((a) => a.id === appId);
      const appName = app ? app.name : appId;
      addToast(
        'Anomaly Triggered',
        `Simulating ${archetype.replace('_', ' ')} on ${appName}. Autoencoder evaluating on next tick...`,
        'info'
      );
      // Fast refresh
      setTimeout(pollData, 1200);
    } catch (e) {
      console.error(e);
      addToast('Simulation Error', 'Failed to inject anomaly archetype', 'error');
    }
  };

  const handleUpdateIncidentStatus = async (incidentId, newStatus) => {
    try {
      await api.updateIncidentStatus(incidentId, newStatus);
      if (selectedIncident && selectedIncident.id === incidentId) {
        setSelectedIncident((prev) => ({ ...prev, status: newStatus }));
      }
      pollData();
      addToast('Status Updated', `Incident ${incidentId} marked as ${newStatus}`, 'success');
    } catch (e) {
      console.error(e);
      addToast('Update Failed', 'Could not update incident status', 'error');
    }
  };

  const pageTitles = {
    overview: 'System Overview',
    applications: 'Monitored Services',
    metrics: 'Live Metrics',
    anomaly: 'Autoencoder Anomaly Detector',
    incidents: 'Incident Log',
    datasets: 'Datasets & Preprocessing',
    training: 'Model Training',
    settings: 'Settings & About',
  };

  const activeIncidentCount = incidents.filter((i) => i.status === 'ACTIVE').length;

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-slate-200">
      {/* Sidebar Navigation */}
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        activeIncidentCount={activeIncidentCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          isMonitoring={isMonitoring}
          onToggleMonitoring={handleToggleMonitoring}
          systemHealth={summary?.system_health_percentage ?? 100}
          onRefresh={pollData}
          onInjectAnomaly={handleInjectAnomaly}
          applications={applications}
          activePageTitle={pageTitles[activePage] || 'Dashboard'}
        />

        <main className="flex-1 p-6 overflow-y-auto">
          {activePage === 'overview' && (
            <Overview
              summary={summary}
              applications={applications}
              metricsHistory={metricsHistory}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === 'applications' && (
            <Applications
              applications={applications}
              onInjectAnomaly={handleInjectAnomaly}
              onInspectInMetrics={(appId) => {
                setSelectedAppIdForMetrics(appId);
                setActivePage('metrics');
              }}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === 'metrics' && (
            <PerformanceMetrics
              metricsHistory={metricsHistory}
              applications={applications}
              selectedAppId={selectedAppIdForMetrics}
              onSelectApp={setSelectedAppIdForMetrics}
              threshold={summary?.threshold ?? 0.44}
            />
          )}

          {activePage === 'anomaly' && (
            <AnomalyDetection
              latestMetric={metricsHistory[metricsHistory.length - 1]}
              modelStatus={modelStatus}
              threshold={summary?.threshold ?? 0.44}
            />
          )}

          {activePage === 'incidents' && (
            <Incidents
              incidents={incidents}
              applications={applications}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              onUpdateStatus={handleUpdateIncidentStatus}
            />
          )}

          {activePage === 'datasets' && (
            <DatasetManagement
              onNavigateToTraining={(dsId) => {
                setSelectedDatasetIdForTraining(dsId);
                setActivePage('training');
              }}
            />
          )}

          {activePage === 'training' && (
            <ModelTraining
              selectedDatasetId={selectedDatasetIdForTraining}
              onModelTrained={(meta) => {
                pollData();
                addToast('Autoencoder Retrained', `Threshold updated to ${meta.threshold}`, 'success');
              }}
            />
          )}

          {activePage === 'settings' && (
            <Settings />
          )}
        </main>
      </div>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onUpdateStatus={handleUpdateIncidentStatus}
        />
      )}

      {/* Global Alert Toasts */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
