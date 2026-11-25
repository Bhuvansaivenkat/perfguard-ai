"""
PerfGuard AI - Intelligent Application Performance Anomaly Detector
Backend API built with FastAPI, PyTorch Deep Autoencoders, and SQLite.
"""

from typing import Dict, Any, List, Optional
import os
import io
import csv
import json
import datetime
import pandas as pd
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel

from .database.db import (
    init_db,
    get_connection,
    get_all_applications,
    get_recent_metrics,
    get_incidents,
    update_incident_status,
    get_dashboard_summary,
    insert_metric_observation
)
from .ml.data_processor import METRICS_CONFIG, METRIC_KEYS, TelemetryDataProcessor
from .ml.autoencoder import AutoencoderAnomalyDetector
from .ml.sample_generator import generate_telemetry_dataset
from .services.explainer import generate_incident_explanation
from .services.monitor_service import MonitorService

# Paths
BASE_DIR = os.path.dirname(__file__)
DATA_DIR = os.path.join(BASE_DIR, "data")
MODELS_DIR = os.path.join(DATA_DIR, "models", "active_model")
SAMPLE_CSV_PATH = os.path.join(DATA_DIR, "sample_performance_metrics.csv")

app = FastAPI(
    title="PerfGuard AI - Application Performance Anomaly Detector API",
    version="1.0.0",
    description="Unsupervised Autoencoder-based AIOps Anomaly Detection and Diagnostic Engine"
)

# CORS middleware for local Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model and monitoring service singletons
detector: AutoencoderAnomalyDetector = AutoencoderAnomalyDetector(threshold_percentile=95.0)
monitor_service: MonitorService = MonitorService(detector)


# ---------------- Startup & Initialization ----------------
@app.on_event("startup")
def startup_event():
    print("[PerfGuard AI] Initializing database and directories...")
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(MODELS_DIR, exist_ok=True)
    init_db()

    # 1. Generate sample dataset if not present
    if not os.path.exists(SAMPLE_CSV_PATH):
        print("[PerfGuard AI] Generating sample performance telemetry dataset...")
        generate_telemetry_dataset(n_samples=1600, anomaly_ratio=0.04, output_path=SAMPLE_CSV_PATH)

        # Register dataset in DB
        conn = get_connection()
        cursor = conn.cursor()
        now_iso = datetime.datetime.now().isoformat()
        cursor.execute("""
        INSERT OR REPLACE INTO datasets (id, filename, original_name, row_count, created_at, file_path, status, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            "dataset-sample-01",
            "sample_performance_metrics.csv",
            "sample_performance_metrics.csv",
            1600,
            now_iso,
            SAMPLE_CSV_PATH,
            "Ready",
            "Default historical performance telemetry covering 7 key metrics with diurnal load cycles and failure signatures"
        ))
        conn.commit()
        conn.close()

    # 2. Load or train active Autoencoder model
    meta_path = os.path.join(MODELS_DIR, "metadata.json")
    if os.path.exists(meta_path):
        print("[PerfGuard AI] Loading existing trained Autoencoder model...")
        global detector
        detector = AutoencoderAnomalyDetector.load(MODELS_DIR)
        monitor_service.detector = detector
    else:
        print("[PerfGuard AI] Training Autoencoder on sample telemetry dataset...")
        df = pd.read_csv(SAMPLE_CSV_PATH)
        # Train on normal observations
        normal_df = df[df["is_anomaly"] == 0] if "is_anomaly" in df.columns else df
        meta = detector.train(normal_df, epochs=45, batch_size=32, lr=0.003, percentile=95.0)
        detector.save(MODELS_DIR)
        monitor_service.detector = detector

        # Save metadata to DB
        conn = get_connection()
        cursor = conn.cursor()
        now_iso = datetime.datetime.now().isoformat()
        cursor.execute("""
        INSERT OR REPLACE INTO model_metadata (id, name, model_type, trained_at, num_samples, epochs, train_loss, val_loss, threshold, percentile, is_active, file_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            "model-v1-autoencoder",
            "Production Deep Autoencoder v1",
            "Deep Symmetric Autoencoder (7-16-8-3-8-16-7)",
            now_iso,
            meta["num_samples"],
            meta["epochs"],
            meta["final_train_loss"],
            meta["final_val_loss"],
            meta["threshold"],
            meta["threshold_percentile"],
            1,
            MODELS_DIR
        ))
        conn.commit()
        conn.close()

    # 3. Seed initial historical metrics if metrics_history is empty
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM metrics_history")
    count = cursor.fetchone()[0]
    if count < 30:
        print("[PerfGuard AI] Seeding initial historical telemetry for dashboard charts...")
        df = pd.read_csv(SAMPLE_CSV_PATH)
        tail_df = df.tail(80)
        apps = get_all_applications()
        for idx, row in tail_df.iterrows():
            app = apps[idx % len(apps)]
            reading = {
                "cpu_utilization": float(row["cpu_utilization"]),
                "memory_utilization": float(row["memory_utilization"]),
                "response_time": float(row["response_time"]),
                "request_rate": float(row["request_rate"]),
                "error_rate": float(row["error_rate"]),
                "network_latency": float(row["network_latency"]),
                "disk_io": float(row["disk_io"]),
            }
            pred = detector.predict_observation(reading)
            top_contrib = pred["top_contributors"][0]["name"] if pred["top_contributors"] else ""
            insert_metric_observation({
                "app_id": app["id"],
                "app_name": app["name"],
                "timestamp": row["timestamp"],
                "cpu_utilization": reading["cpu_utilization"],
                "memory_utilization": reading["memory_utilization"],
                "response_time": reading["response_time"],
                "request_rate": reading["request_rate"],
                "error_rate": reading["error_rate"],
                "network_latency": reading["network_latency"],
                "disk_io": reading["disk_io"],
                "mse": pred["mse"],
                "threshold": pred["threshold"],
                "anomaly_score": pred["anomaly_score"],
                "severity": pred["severity"],
                "is_anomaly": pred["is_anomaly"],
                "top_contributor": top_contrib
            })
    conn.close()

    # Start live monitoring service by default so dashboard is immediately live!
    monitor_service.start()
    print("[PerfGuard AI] Startup complete. Live monitoring active.")


@app.on_event("shutdown")
def shutdown_event():
    print("[PerfGuard AI] Stopping monitoring service...")
    monitor_service.stop()


# ---------------- API Models ----------------
class PredictPayload(BaseModel):
    cpu_utilization: float
    memory_utilization: float
    response_time: float
    request_rate: float
    error_rate: float
    network_latency: float
    disk_io: float
    app_name: Optional[str] = "Generic Application"


class TrainPayload(BaseModel):
    epochs: int = 40
    batch_size: int = 32
    lr: float = 0.003
    percentile: float = 95.0
    scaler_type: str = "standard"
    dataset_id: Optional[str] = None


class IncidentStatusUpdate(BaseModel):
    status: str  # ACTIVE, INVESTIGATING, RESOLVED


class AnomalyInjectionPayload(BaseModel):
    app_id: str
    archetype: str  # cpu_spike, memory_leak, error_storm, network_choke, disk_burst


class MonitorConfigPayload(BaseModel):
    interval_seconds: float


# ---------------- Metric Configuration ----------------
@app.get("/api/metrics-config")
def get_metrics_config():
    return {"metrics": METRICS_CONFIG, "keys": METRIC_KEYS}


# ---------------- Dashboard & Applications ----------------
@app.get("/api/dashboard/summary")
def get_summary():
    summary = get_dashboard_summary()
    summary["monitoring_active"] = monitor_service.is_running
    summary["threshold"] = detector.threshold
    summary["model_trained"] = detector.is_trained
    return summary


@app.get("/api/applications")
def list_applications():
    return {"applications": get_all_applications()}


# ---------------- Time-Series Metrics ----------------
@app.get("/api/metrics/recent")
def fetch_recent_metrics(app_id: Optional[str] = "all", limit: int = 70):
    records = get_recent_metrics(app_id=app_id, limit=limit)
    return {
        "metrics": records,
        "count": len(records),
        "threshold": detector.threshold,
        "active_app_id": app_id
    }


# ---------------- Model Inference & Prediction ----------------
@app.post("/api/model/predict")
def predict_anomaly(payload: PredictPayload):
    metric_dict = {
        "cpu_utilization": payload.cpu_utilization,
        "memory_utilization": payload.memory_utilization,
        "response_time": payload.response_time,
        "request_rate": payload.request_rate,
        "error_rate": payload.error_rate,
        "network_latency": payload.network_latency,
        "disk_io": payload.disk_io,
    }
    pred = detector.predict_observation(metric_dict)
    explanation = generate_incident_explanation(payload.app_name or "Application", pred, metric_dict)

    return {
        "prediction": pred,
        "explanation": explanation,
        "input_metrics": metric_dict
    }


# ---------------- Model Training & Status ----------------
@app.get("/api/model/status")
def get_model_status():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM model_metadata WHERE is_active = 1 ORDER BY trained_at DESC LIMIT 1")
    row = cursor.fetchone()
    db_meta = dict(row) if row else {}
    conn.close()

    return {
        "is_trained": detector.is_trained,
        "threshold": detector.threshold,
        "threshold_percentile": detector.threshold_percentile,
        "mean_error": detector.mean_train_error,
        "std_error": detector.std_train_error,
        "max_error": detector.max_train_error,
        "history": detector.history,
        "metadata": detector.metadata,
        "db_record": db_meta
    }


@app.post("/api/model/train")
def train_model(payload: TrainPayload):
    # Resolve dataset
    dataset_file = SAMPLE_CSV_PATH
    if payload.dataset_id:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT file_path FROM datasets WHERE id = ?", (payload.dataset_id,))
        row = cursor.fetchone()
        conn.close()
        if row and os.path.exists(row[0]):
            dataset_file = row[0]

    if not os.path.exists(dataset_file):
        raise HTTPException(status_code=404, detail="Dataset file not found.")

    df = pd.read_csv(dataset_file)
    valid, missing = detector.processor.validate_dataframe(df)
    if not valid:
        raise HTTPException(status_code=400, detail=f"Missing required metric columns: {missing}")

    # Use normal observations for unsupervised baseline training
    normal_df = df[df["is_anomaly"] == 0] if "is_anomaly" in df.columns else df

    detector.scaler_type = payload.scaler_type
    detector.processor = TelemetryDataProcessor(scaler_type=payload.scaler_type)

    meta = detector.train(
        normal_df,
        epochs=payload.epochs,
        batch_size=payload.batch_size,
        lr=payload.lr,
        percentile=payload.percentile
    )
    detector.save(MODELS_DIR)

    # Save to model_metadata table
    conn = get_connection()
    cursor = conn.cursor()
    model_id = f"model-{datetime.datetime.now().strftime('%Y%m%d-%H%M%S')}"
    cursor.execute("UPDATE model_metadata SET is_active = 0")
    cursor.execute("""
    INSERT INTO model_metadata (id, name, model_type, trained_at, num_samples, epochs, train_loss, val_loss, threshold, percentile, is_active, file_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        model_id,
        f"Autoencoder Retrained ({payload.percentile}th %ile)",
        f"Deep Symmetric Autoencoder (7-16-8-3-8-16-7) [{payload.scaler_type}]",
        datetime.datetime.now().isoformat(),
        meta["num_samples"],
        meta["epochs"],
        meta["final_train_loss"],
        meta["final_val_loss"],
        meta["threshold"],
        meta["threshold_percentile"],
        1,
        MODELS_DIR
    ))
    conn.commit()
    conn.close()

    return {
        "status": "success",
        "message": "Autoencoder neural network successfully trained and activated.",
        "metadata": meta,
        "history": detector.history
    }


# ---------------- Incidents Management ----------------
@app.get("/api/incidents")
def list_incidents(
    severity: Optional[str] = "ALL",
    status: Optional[str] = "ALL",
    app_id: Optional[str] = "all",
    limit: int = 100
):
    incidents = get_incidents(severity=severity, status=status, app_id=app_id, limit=limit)
    return {"incidents": incidents, "count": len(incidents)}


@app.patch("/api/incidents/{incident_id}")
def update_incident(incident_id: str, payload: IncidentStatusUpdate):
    success = update_incident_status(incident_id, payload.status)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found.")
    return {"status": "success", "incident_id": incident_id, "new_status": payload.status}


@app.get("/api/incidents/export/csv")
def export_incidents_csv():
    incidents = get_incidents(limit=500)
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Incident ID", "Application", "Title", "Severity", "Status",
        "Detected At", "Resolved At", "Anomaly Score", "Reconstruction MSE",
        "Threshold", "Root Cause", "Explanation", "Recommendations"
    ])

    for inc in incidents:
        recs_str = "; ".join(inc.get("recommendations", []))
        writer.writerow([
            inc["id"],
            inc["app_name"],
            inc["title"],
            inc["severity"],
            inc["status"],
            inc["detected_at"],
            inc.get("resolved_at", ""),
            inc.get("anomaly_score", 0.0),
            inc.get("mse", 0.0),
            inc.get("threshold", 0.0),
            inc.get("root_cause", ""),
            inc.get("explanation", ""),
            recs_str
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=perfguard_incidents_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"}
    )


# ---------------- Dataset Management ----------------
@app.get("/api/datasets")
def list_datasets():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM datasets ORDER BY created_at DESC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {"datasets": rows}


@app.post("/api/datasets/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    description: Optional[str] = Form("User uploaded application metrics CSV")
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")

    valid, missing = detector.processor.validate_dataframe(df)
    if not valid:
        raise HTTPException(
            status_code=400,
            detail=f"CSV missing required metric columns: {', '.join(missing)}. Required: {', '.join(METRIC_KEYS)}"
        )

    # Save to disk
    dataset_id = f"dataset-{datetime.datetime.now().strftime('%Y%m%d-%H%M%S')}"
    save_path = os.path.join(DATA_DIR, f"{dataset_id}_{file.filename}")
    df.to_csv(save_path, index=False)

    # Save to DB
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO datasets (id, filename, original_name, row_count, created_at, file_path, status, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        dataset_id,
        f"{dataset_id}_{file.filename}",
        file.filename,
        len(df),
        datetime.datetime.now().isoformat(),
        save_path,
        "Ready",
        description
    ))
    conn.commit()
    conn.close()

    return {
        "status": "success",
        "dataset_id": dataset_id,
        "row_count": len(df),
        "columns": list(df.columns),
        "message": "Dataset uploaded and validated successfully."
    }


@app.get("/api/datasets/{dataset_id}/preview")
def preview_dataset(dataset_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM datasets WHERE id = ?", (dataset_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Dataset not found")

    ds = dict(row)
    file_path = ds["file_path"]
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Dataset file missing on disk")

    df = pd.read_csv(file_path)

    import math

    # Calculate statistics safely without NaN
    stats = {}
    for col in METRIC_KEYS:
        if col in df.columns:
            m_val = float(df[col].mean()) if not df[col].isna().all() else 0.0
            s_val = float(df[col].std()) if not df[col].isna().all() else 0.0
            min_val = float(df[col].min()) if not df[col].isna().all() else 0.0
            max_val = float(df[col].max()) if not df[col].isna().all() else 0.0
            med_val = float(df[col].median()) if not df[col].isna().all() else 0.0

            stats[col] = {
                "mean": round(0.0 if (math.isnan(m_val) or math.isinf(m_val)) else m_val, 2),
                "std": round(0.0 if (math.isnan(s_val) or math.isinf(s_val)) else s_val, 2),
                "min": round(0.0 if (math.isnan(min_val) or math.isinf(min_val)) else min_val, 2),
                "max": round(0.0 if (math.isnan(max_val) or math.isinf(max_val)) else max_val, 2),
                "median": round(0.0 if (math.isnan(med_val) or math.isinf(med_val)) else med_val, 2),
                "null_count": int(df[col].isna().sum())
            }

    raw_records = df.head(30).to_dict(orient="records")
    preview_rows = [
        {k: (None if isinstance(v, float) and (math.isnan(v) or math.isinf(v)) else v) for k, v in row.items()}
        for row in raw_records
    ]

    return {
        "dataset": ds,
        "preview_rows": preview_rows,
        "statistics": stats,
        "total_rows": len(df)
    }


# ---------------- Real-time Monitoring Simulator Controls ----------------
@app.post("/api/monitoring/start")
def start_monitoring():
    monitor_service.start()
    return {"status": "started", "is_running": True, "interval_seconds": monitor_service.interval_seconds}


@app.post("/api/monitoring/stop")
def stop_monitoring():
    monitor_service.stop()
    return {"status": "stopped", "is_running": False}


@app.get("/api/monitoring/status")
def get_monitoring_status():
    return {
        "is_running": monitor_service.is_running,
        "interval_seconds": monitor_service.interval_seconds,
        "step_counter": monitor_service.step_counter,
        "latest_telemetry": monitor_service.latest_telemetry
    }


@app.post("/api/monitoring/config")
def config_monitoring(payload: MonitorConfigPayload):
    monitor_service.set_interval(payload.interval_seconds)
    return {"status": "updated", "interval_seconds": monitor_service.interval_seconds}


@app.post("/api/monitoring/inject-anomaly")
def inject_anomaly(payload: AnomalyInjectionPayload):
    monitor_service.trigger_anomaly_injection(payload.app_id, payload.archetype)
    return {
        "status": "injected",
        "app_id": payload.app_id,
        "archetype": payload.archetype,
        "message": f"Anomaly archetype '{payload.archetype}' scheduled for {payload.app_id} on next simulator tick."
    }
