"""
Initialization and One-Time Training Script for PerfGuard AI.
Generates baseline telemetry dataset and trains the production Autoencoder model.
"""

import os
import sys
import datetime
import pandas as pd

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.database.db import init_db, get_connection
from backend.ml.sample_generator import generate_telemetry_dataset
from backend.ml.autoencoder import AutoencoderAnomalyDetector

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
MODELS_DIR = os.path.join(DATA_DIR, "models", "active_model")
SAMPLE_CSV_PATH = os.path.join(DATA_DIR, "sample_performance_metrics.csv")

def main():
    print("=== PerfGuard AI Initialization ===")
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(MODELS_DIR, exist_ok=True)
    
    print("[1/3] Initializing SQLite schema and seeding applications...")
    init_db()

    print("[2/3] Generating realistic multi-metric telemetry dataset (1,600 samples)...")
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

    print("[3/3] Training deep symmetric Autoencoder neural network on normal patterns...")
    df = pd.read_csv(SAMPLE_CSV_PATH)
    normal_df = df[df["is_anomaly"] == 0]
    
    detector = AutoencoderAnomalyDetector(threshold_percentile=95.0, scaler_type="standard")
    meta = detector.train(normal_df, epochs=45, batch_size=32, lr=0.003, percentile=95.0)
    detector.save(MODELS_DIR)

    # Save to database
    conn = get_connection()
    cursor = conn.cursor()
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

    print(f"-> Model Trained Successfully!")
    print(f"   Final Train Loss: {meta['final_train_loss']:.6f}")
    print(f"   Final Val Loss:   {meta['final_val_loss']:.6f}")
    print(f"   Calculated Anomaly Threshold: {meta['threshold']:.6f} (95th %ile)")
    print(f"   Saved to: {MODELS_DIR}")
    print("=== System Ready ===")

if __name__ == "__main__":
    main()
