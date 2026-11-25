"""
Unsupervised Autoencoder Neural Network for Application Performance Anomaly Detection.
Implemented in PyTorch with dynamic statistical thresholding, MSE error calculation,
and per-metric reconstruction attribution.
"""

from typing import Dict, List, Tuple, Any, Optional
import os
import json
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset

from .data_processor import TelemetryDataProcessor, METRIC_KEYS, METRICS_CONFIG


class AutoencoderNet(nn.Module):
    """
    Symmetric deep autoencoder network for 7 performance metrics.
    Compresses 7D metric telemetry to a 3D latent bottleneck manifold.
    """
    def __init__(self, input_dim: int = 7, latent_dim: int = 3):
        super(AutoencoderNet, self).__init__()

        # Encoder
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 16),
            nn.BatchNorm1d(16),
            nn.LeakyReLU(0.1),
            nn.Linear(16, 8),
            nn.BatchNorm1d(8),
            nn.LeakyReLU(0.1),
            nn.Linear(8, latent_dim),
        )

        # Decoder
        self.decoder = nn.Sequential(
            nn.Linear(latent_dim, 8),
            nn.BatchNorm1d(8),
            nn.LeakyReLU(0.1),
            nn.Linear(8, 16),
            nn.BatchNorm1d(16),
            nn.LeakyReLU(0.1),
            nn.Linear(16, input_dim),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        latent = self.encoder(x)
        reconstruction = self.decoder(latent)
        return reconstruction


class AutoencoderAnomalyDetector:
    """
    High-level Autoencoder Anomaly Detector for Telemetry.
    Learns normal performance patterns, computes MSE reconstruction loss,
    and dynamically establishes statistical thresholding.
    """

    def __init__(
        self,
        input_dim: int = 7,
        latent_dim: int = 3,
        threshold_percentile: float = 95.0,
        scaler_type: str = "standard"
    ):
        self.input_dim = input_dim
        self.latent_dim = latent_dim
        self.threshold_percentile = threshold_percentile
        self.scaler_type = scaler_type

        self.model: Optional[AutoencoderNet] = None
        self.processor: TelemetryDataProcessor = TelemetryDataProcessor(scaler_type=scaler_type)

        # Thresholds and statistics
        self.threshold: float = 0.5
        self.mean_train_error: float = 0.1
        self.std_train_error: float = 0.05
        self.max_train_error: float = 0.5

        # Training history
        self.history: Dict[str, List[float]] = {"train_loss": [], "val_loss": []}
        self.is_trained: bool = False
        self.metadata: Dict[str, Any] = {}

    def _init_model(self):
        self.model = AutoencoderNet(self.input_dim, self.latent_dim)
        self.model.eval()

    def train(
        self,
        df: pd.DataFrame,
        epochs: int = 40,
        batch_size: int = 32,
        lr: float = 0.003,
        val_split: float = 0.15,
        percentile: Optional[float] = None,
        callback: Optional[Any] = None
    ) -> Dict[str, Any]:
        """
        Train the autoencoder on historical normal performance data.
        """
        if percentile is not None:
            self.threshold_percentile = percentile

        # 1. Normalize data
        clean_df = self.processor.clean_and_impute(df)
        X = self.processor.fit_transform(clean_df)

        # Train / Validation split
        n_samples = len(X)
        indices = np.random.permutation(n_samples)
        val_size = int(n_samples * val_split)
        train_idx, val_idx = indices[val_size:], indices[:val_size]

        X_train = torch.tensor(X[train_idx], dtype=torch.float32)
        X_val = torch.tensor(X[val_idx], dtype=torch.float32) if val_size > 0 else X_train

        train_dataset = TensorDataset(X_train, X_train)
        train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)

        # 2. Build model and optimizer
        self._init_model()
        criterion = nn.MSELoss()
        optimizer = optim.AdamW(self.model.parameters(), lr=lr, weight_decay=1e-4)
        scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', factor=0.5, patience=5)

        self.history = {"train_loss": [], "val_loss": []}

        # 3. Training Loop
        self.model.train()
        for epoch in range(1, epochs + 1):
            epoch_loss = 0.0
            for batch_x, _ in train_loader:
                optimizer.zero_grad()
                outputs = self.model(batch_x)
                loss = criterion(outputs, batch_x)
                loss.backward()
                optimizer.step()
                epoch_loss += loss.item() * len(batch_x)

            train_loss = epoch_loss / len(X_train)

            # Validation pass
            self.model.eval()
            with torch.no_grad():
                val_outputs = self.model(X_val)
                val_loss = criterion(val_outputs, X_val).item()
            self.model.train()

            scheduler.step(val_loss)

            self.history["train_loss"].append(round(train_loss, 6))
            self.history["val_loss"].append(round(val_loss, 6))

            if callback:
                callback(epoch, epochs, train_loss, val_loss)

        # 4. Statistical Dynamic Threshold Calculation
        self.model.eval()
        with torch.no_grad():
            X_tensor = torch.tensor(X, dtype=torch.float32)
            recon_tensor = self.model(X_tensor)
            # Per-sample MSE: (N, D) -> (N,)
            squared_diffs = ((X_tensor - recon_tensor) ** 2).numpy()
            sample_errors = np.mean(squared_diffs, axis=1)

        self.mean_train_error = float(np.mean(sample_errors))
        self.std_train_error = float(np.std(sample_errors))
        self.max_train_error = float(np.max(sample_errors))

        # Dynamic statistical threshold at specified percentile (e.g., 95th or 99th)
        self.threshold = float(np.percentile(sample_errors, self.threshold_percentile))
        # Ensure a minimum safety margin
        if self.threshold < 0.05:
            self.threshold = 0.05

        self.is_trained = True

        self.metadata = {
            "num_samples": n_samples,
            "epochs": epochs,
            "final_train_loss": self.history["train_loss"][-1],
            "final_val_loss": self.history["val_loss"][-1],
            "threshold": round(self.threshold, 6),
            "threshold_percentile": self.threshold_percentile,
            "mean_error": round(self.mean_train_error, 6),
            "std_error": round(self.std_train_error, 6),
            "max_error": round(self.max_train_error, 6),
            "latent_dim": self.latent_dim,
            "scaler_type": self.scaler_type
        }

        return self.metadata

    def predict_observation(self, metric_dict: Dict[str, float]) -> Dict[str, Any]:
        """
        Evaluate a single telemetry observation.
        Calculates MSE, anomaly score, severity, and per-metric contribution.
        """
        if not self.is_trained or self.model is None:
            # Fallback initialization if model not trained yet
            self._init_model()
            self.threshold = 0.35

        # 1. Preprocess & Normalize
        x_norm = self.processor.transform_single(metric_dict)
        x_tensor = torch.tensor(x_norm, dtype=torch.float32)

        # 2. Reconstruct
        self.model.eval()
        with torch.no_grad():
            recon_tensor = self.model(x_tensor)
            recon_norm = recon_tensor.numpy()

        # 3. Inverse transform reconstructed values to original metric units
        recon_original = self.processor.inverse_transform(recon_norm)[0]

        # 4. Calculate per-metric squared errors & overall MSE
        squared_errors = ((x_norm[0] - recon_norm[0]) ** 2)
        total_squared_error = float(np.sum(squared_errors))
        mse = float(np.mean(squared_errors))

        # 5. Threshold comparison
        is_anomaly = bool(mse > self.threshold)

        # 6. Calculate Anomaly Score (0 - 100)
        # 0-50 maps to [0, threshold]. 50-100 maps to > threshold.
        if mse <= self.threshold:
            anomaly_score = float((mse / max(self.threshold, 1e-6)) * 48.0)
        else:
            ratio = (mse - self.threshold) / max(self.threshold, 1e-6)
            # Logarithmic/linear scaling above threshold
            anomaly_score = float(min(100.0, 50.0 + (ratio / 2.5) * 50.0))
        anomaly_score = round(max(0.0, min(100.0, anomaly_score)), 2)

        # 7. Severity classification
        if not is_anomaly or anomaly_score < 50.0:
            severity = "Normal"
        elif anomaly_score < 65.0:
            severity = "Low"
        elif anomaly_score < 80.0:
            severity = "Medium"
        elif anomaly_score < 90.0:
            severity = "High"
        else:
            severity = "Critical"

        # 8. Per-metric feature attribution (contribution %)
        metric_contributions = {}
        metric_errors = {}
        reconstructed_dict = {}
        deviations = {}

        denom = total_squared_error if total_squared_error > 1e-9 else 1e-9
        for i, key in enumerate(METRIC_KEYS):
            sq_err = float(squared_errors[i])
            pct = round((sq_err / denom) * 100.0, 1)
            metric_contributions[key] = pct
            metric_errors[key] = round(sq_err, 4)

            actual_val = float(metric_dict.get(key, 0.0))
            expected_val = float(recon_original[i])
            reconstructed_dict[key] = round(expected_val, 2)
            deviations[key] = round(actual_val - expected_val, 2)

        # Sort top contributors
        sorted_contributors = sorted(
            [
                {
                    "metric": k,
                    "name": next(m["name"] for m in METRICS_CONFIG if m["id"] == k),
                    "unit": next(m["unit"] for m in METRICS_CONFIG if m["id"] == k),
                    "actual": float(metric_dict.get(k, 0.0)),
                    "expected": reconstructed_dict[k],
                    "deviation": deviations[k],
                    "contribution_pct": metric_contributions[k],
                    "squared_error": metric_errors[k]
                }
                for k in METRIC_KEYS
            ],
            key=lambda x: x["contribution_pct"],
            reverse=True
        )

        return {
            "mse": round(mse, 6),
            "threshold": round(self.threshold, 6),
            "is_anomaly": is_anomaly,
            "anomaly_score": anomaly_score,
            "severity": severity,
            "metric_contributions": metric_contributions,
            "metric_errors": metric_errors,
            "reconstructed_values": reconstructed_dict,
            "deviations": deviations,
            "top_contributors": sorted_contributors
        }

    def save(self, directory: str):
        """Save model weights, scaler, and configuration."""
        os.makedirs(directory, exist_ok=True)
        model_path = os.path.join(directory, "autoencoder_weights.pt")
        scaler_path = os.path.join(directory, "scaler.joblib")
        meta_path = os.path.join(directory, "metadata.json")

        if self.model is not None:
            torch.save(self.model.state_dict(), model_path)
        self.processor.save(scaler_path)

        meta = {
            "input_dim": self.input_dim,
            "latent_dim": self.latent_dim,
            "threshold": self.threshold,
            "threshold_percentile": self.threshold_percentile,
            "scaler_type": self.scaler_type,
            "mean_train_error": self.mean_train_error,
            "std_train_error": self.std_train_error,
            "max_train_error": self.max_train_error,
            "is_trained": self.is_trained,
            "history": self.history,
            "metadata": self.metadata
        }
        with open(meta_path, "w") as f:
            json.dump(meta, f, indent=2)

    @classmethod
    def load(cls, directory: str) -> "AutoencoderAnomalyDetector":
        """Load trained autoencoder and configuration from disk."""
        meta_path = os.path.join(directory, "metadata.json")
        scaler_path = os.path.join(directory, "scaler.joblib")
        model_path = os.path.join(directory, "autoencoder_weights.pt")

        if not os.path.exists(meta_path):
            raise FileNotFoundError(f"Metadata not found in {directory}")

        with open(meta_path, "r") as f:
            meta = json.load(f)

        detector = cls(
            input_dim=meta.get("input_dim", 7),
            latent_dim=meta.get("latent_dim", 3),
            threshold_percentile=meta.get("threshold_percentile", 95.0),
            scaler_type=meta.get("scaler_type", "standard")
        )
        detector.threshold = meta.get("threshold", 0.5)
        detector.mean_train_error = meta.get("mean_train_error", 0.1)
        detector.std_train_error = meta.get("std_train_error", 0.05)
        detector.max_train_error = meta.get("max_train_error", 0.5)
        detector.history = meta.get("history", {"train_loss": [], "val_loss": []})
        detector.metadata = meta.get("metadata", {})
        detector.is_trained = meta.get("is_trained", False)

        if os.path.exists(scaler_path):
            detector.processor = TelemetryDataProcessor.load(scaler_path)

        if os.path.exists(model_path):
            detector._init_model()
            detector.model.load_state_dict(torch.load(model_path, map_location=torch.device('cpu')))
            detector.model.eval()

        return detector
