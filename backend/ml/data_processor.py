"""
Data Processor and Metric Definitions for PerfGuard AI.
Handles normalization, validation, imputation, and feature transformations.
"""

from typing import List, Dict, Tuple, Any, Optional
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, MinMaxScaler
import joblib
import os

METRICS_CONFIG = [
    {
        "id": "cpu_utilization",
        "name": "CPU Utilization",
        "unit": "%",
        "min": 0.0,
        "max": 100.0,
        "normal_min": 15.0,
        "normal_max": 60.0,
        "description": "Processor execution capacity in use",
        "color": "#38bdf8"  # Sky blue
    },
    {
        "id": "memory_utilization",
        "name": "Memory Utilization",
        "unit": "%",
        "min": 0.0,
        "max": 100.0,
        "normal_min": 30.0,
        "normal_max": 70.0,
        "description": "Resident RAM memory consumption",
        "color": "#a855f7"  # Purple
    },
    {
        "id": "response_time",
        "name": "Response Time",
        "unit": "ms",
        "min": 0.0,
        "max": 10000.0,
        "normal_min": 35.0,
        "normal_max": 220.0,
        "description": "End-to-end request round-trip latency",
        "color": "#f59e0b"  # Amber
    },
    {
        "id": "request_rate",
        "name": "Request Rate",
        "unit": "req/s",
        "min": 0.0,
        "max": 5000.0,
        "normal_min": 120.0,
        "normal_max": 500.0,
        "description": "Throughput volume served per second",
        "color": "#10b981"  # Emerald
    },
    {
        "id": "error_rate",
        "name": "Error Rate",
        "unit": "%",
        "min": 0.0,
        "max": 100.0,
        "normal_min": 0.01,
        "normal_max": 1.2,
        "description": "Proportion of failed HTTP 5xx responses",
        "color": "#ef4444"  # Red
    },
    {
        "id": "network_latency",
        "name": "Network Latency",
        "unit": "ms",
        "min": 0.0,
        "max": 1000.0,
        "normal_min": 5.0,
        "normal_max": 35.0,
        "description": "Network packet transit and queue delay",
        "color": "#6366f1"  # Indigo
    },
    {
        "id": "disk_io",
        "name": "Disk I/O",
        "unit": "MB/s",
        "min": 0.0,
        "max": 1000.0,
        "normal_min": 8.0,
        "normal_max": 65.0,
        "description": "Storage subsystem read/write throughput",
        "color": "#ec4899"  # Pink
    }
]

METRIC_KEYS = [m["id"] for m in METRICS_CONFIG]


class TelemetryDataProcessor:
    """Handles scaling and validation for the 7 application performance metrics."""

    def __init__(self, scaler_type: str = "standard"):
        self.scaler_type = scaler_type
        if scaler_type == "minmax":
            self.scaler = MinMaxScaler()
        else:
            self.scaler = StandardScaler()
        self.is_fitted = False
        self.feature_names = METRIC_KEYS

    def validate_dataframe(self, df: pd.DataFrame) -> Tuple[bool, List[str]]:
        """Verify that the dataframe contains all required metrics."""
        missing = [m for m in METRIC_KEYS if m not in df.columns]
        if missing:
            return False, missing
        return True, []

    def clean_and_impute(self, df: pd.DataFrame) -> pd.DataFrame:
        """Handle missing values, invalid infinities, and bounds clipping."""
        df_clean = df[METRIC_KEYS].copy()

        # Replace inf with nan
        df_clean.replace([np.inf, -np.inf], np.nan, inplace=True)

        # Impute missing values with column median, fallback to normal midpoint
        for metric in METRICS_CONFIG:
            k = metric["id"]
            if df_clean[k].isna().any():
                default_val = (metric["normal_min"] + metric["normal_max"]) / 2.0
                median_val = df_clean[k].median()
                fill_val = median_val if not np.isnan(median_val) else default_val
                df_clean[k].fillna(fill_val, inplace=True)

            # Enforce physical non-negativity
            df_clean[k] = df_clean[k].clip(lower=0.0)

        return df_clean

    def fit(self, df: pd.DataFrame) -> "TelemetryDataProcessor":
        """Fit scaler on clean historical performance metrics."""
        clean_df = self.clean_and_impute(df)
        self.scaler.fit(clean_df[METRIC_KEYS].values)
        self.is_fitted = True
        return self

    def transform(self, df: pd.DataFrame) -> np.ndarray:
        """Transform dataframe to normalized numpy array."""
        if not self.is_fitted:
            raise ValueError("DataProcessor scaler is not yet fitted. Fit first or load saved scaler.")
        clean_df = self.clean_and_impute(df)
        return self.scaler.transform(clean_df[METRIC_KEYS].values)

    def fit_transform(self, df: pd.DataFrame) -> np.ndarray:
        return self.fit(df).transform(df)

    def inverse_transform(self, array: np.ndarray) -> np.ndarray:
        """Convert normalized values back to original metric units."""
        if not self.is_fitted:
            raise ValueError("DataProcessor scaler is not fitted.")
        return self.scaler.inverse_transform(array)

    def transform_single(self, metric_dict: Dict[str, float]) -> np.ndarray:
        """Transform a single dictionary of metrics into normalized 1xD vector."""
        row = [float(metric_dict.get(k, 0.0)) for k in METRIC_KEYS]
        arr = np.array([row])
        if not self.is_fitted:
            # Fallback scaling if not yet fitted
            return (arr - 50.0) / 25.0
        return self.scaler.transform(arr)

    def save(self, filepath: str):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({
            "scaler": self.scaler,
            "scaler_type": self.scaler_type,
            "is_fitted": self.is_fitted,
            "feature_names": self.feature_names
        }, filepath)

    @classmethod
    def load(cls, filepath: str) -> "TelemetryDataProcessor":
        data = joblib.load(filepath)
        processor = cls(scaler_type=data.get("scaler_type", "standard"))
        processor.scaler = data["scaler"]
        processor.is_fitted = data["is_fitted"]
        processor.feature_names = data.get("feature_names", METRIC_KEYS)
        return processor
