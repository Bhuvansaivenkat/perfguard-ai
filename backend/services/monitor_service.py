"""
Real-Time Monitoring and Simulation Service for PerfGuard AI.
Manages continuous telemetry streaming, invokes the PyTorch Autoencoder in real time,
persists metrics to SQLite, updates application health, and triggers incidents on anomalies.
"""

from typing import Dict, Any, List, Optional
import threading
import time
import datetime
import random
import uuid
import numpy as np

from ..database.db import (
    get_all_applications,
    update_application_status,
    insert_metric_observation,
    insert_incident,
    get_incidents
)
from ..ml.autoencoder import AutoencoderAnomalyDetector
from ..ml.data_processor import METRICS_CONFIG, METRIC_KEYS
from .explainer import generate_incident_explanation


class MonitorService:
    def __init__(self, detector: AutoencoderAnomalyDetector):
        self.detector = detector
        self.is_running = False
        self.interval_seconds = 2.0
        self.worker_thread: Optional[threading.Thread] = None
        self.stop_event = threading.Event()

        # Injected anomaly for user demonstration
        self.injected_anomaly: Optional[Dict[str, Any]] = None

        # Lock for thread-safety
        self.lock = threading.Lock()

        # State tracking for incident cooldown to avoid duplicate storms
        self.app_incident_cooldown: Dict[str, float] = {}

        # Cache of latest telemetry per application
        self.latest_telemetry: Dict[str, Dict[str, Any]] = {}

        # Baselines for natural drift simulation
        self.step_counter = 0

    def start(self):
        with self.lock:
            if self.is_running:
                return
            self.is_running = True
            self.stop_event.clear()
            self.worker_thread = threading.Thread(target=self._run_loop, daemon=True)
            self.worker_thread.start()

    def stop(self):
        with self.lock:
            self.is_running = False
            self.stop_event.set()

    def set_interval(self, seconds: float):
        with self.lock:
            self.interval_seconds = max(0.5, min(10.0, float(seconds)))

    def trigger_anomaly_injection(self, app_id: str, archetype: str):
        """
        Allows interactive demonstration: user triggers a specific anomaly scenario.
        archetypes: 'cpu_spike', 'memory_leak', 'error_storm', 'network_choke', 'disk_burst'
        """
        with self.lock:
            self.injected_anomaly = {
                "app_id": app_id,
                "archetype": archetype,
                "created_at": time.time()
            }

    def _generate_normal_reading(self, app: Dict[str, Any], t_step: int) -> Dict[str, float]:
        """Generate realistic normal reading with application personality."""
        app_id = app["id"]
        # Different apps have slightly different profiles
        profile_multipliers = {
            "app-payment": {"cpu": 1.1, "mem": 1.2, "resp": 1.1, "err": 0.8},
            "app-auth": {"cpu": 0.8, "mem": 0.9, "resp": 0.6, "err": 0.3},
            "app-ecommerce": {"cpu": 1.3, "mem": 1.3, "resp": 1.4, "err": 1.2},
            "app-database": {"cpu": 1.4, "mem": 1.5, "resp": 0.5, "err": 0.2},
            "app-user-mgmt": {"cpu": 0.7, "mem": 0.8, "resp": 0.8, "err": 0.4},
        }.get(app_id, {"cpu": 1.0, "mem": 1.0, "resp": 1.0, "err": 1.0})

        cycle = 0.5 * (1 + np.sin(t_step * 0.05))

        req_rate = (200 + cycle * 180 + np.random.normal(0, 10)) * profile_multipliers.get("cpu", 1.0)
        req_rate = max(100.0, min(600.0, req_rate))

        cpu = 22.0 + (req_rate / 600.0) * 28.0 + np.random.normal(0, 2.0)
        cpu = max(15.0, min(65.0, cpu))

        mem = 40.0 + cycle * 12.0 + np.random.normal(0, 1.5)
        mem = max(30.0, min(70.0, mem))

        resp = 45.0 + (req_rate / 600.0) * 65.0 + np.random.normal(0, 4.0)
        resp = max(35.0, min(160.0, resp))

        err = max(0.01, min(0.6, 0.08 + np.random.exponential(0.05)))
        net = max(6.0, min(28.0, 12.0 + np.random.normal(0, 2.0)))
        disk = max(10.0, min(50.0, 18.0 + (req_rate / 600.0) * 20.0 + np.random.normal(0, 3.0)))

        return {
            "cpu_utilization": round(cpu, 2),
            "memory_utilization": round(mem, 2),
            "response_time": round(resp, 2),
            "request_rate": round(req_rate, 2),
            "error_rate": round(err, 2),
            "network_latency": round(net, 2),
            "disk_io": round(disk, 2)
        }

    def _apply_injected_anomaly(self, reading: Dict[str, float], archetype: str) -> Dict[str, float]:
        """Mutate normal reading into an anomalous failure pattern."""
        r = dict(reading)
        if archetype == "cpu_spike":
            r["cpu_utilization"] = round(random.uniform(92.0, 98.5), 2)
            r["response_time"] = round(random.uniform(1800.0, 3400.0), 2)
            r["request_rate"] = round(random.uniform(650.0, 900.0), 2)
            r["error_rate"] = round(random.uniform(4.5, 9.8), 2)

        elif archetype == "memory_leak":
            r["memory_utilization"] = round(random.uniform(94.0, 99.1), 2)
            r["disk_io"] = round(random.uniform(220.0, 420.0), 2)  # paging/swapping
            r["response_time"] = round(random.uniform(850.0, 1950.0), 2)
            r["cpu_utilization"] = round(random.uniform(75.0, 89.0), 2)

        elif archetype == "error_storm":
            r["error_rate"] = round(random.uniform(25.0, 68.0), 2)
            r["response_time"] = round(random.uniform(2100.0, 4800.0), 2)
            r["cpu_utilization"] = round(random.uniform(35.0, 50.0), 2)

        elif archetype == "network_choke":
            r["network_latency"] = round(random.uniform(210.0, 490.0), 2)
            r["response_time"] = round(random.uniform(1200.0, 2800.0), 2)

        elif archetype == "disk_burst":
            r["disk_io"] = round(random.uniform(280.0, 540.0), 2)
            r["cpu_utilization"] = round(random.uniform(84.0, 95.0), 2)
            r["response_time"] = round(random.uniform(950.0, 2400.0), 2)

        return r

    def _run_loop(self):
        while not self.stop_event.is_set():
            try:
                self.step_counter += 1
                apps = get_all_applications()
                now_iso = datetime.datetime.now().isoformat()

                # Check if an injected anomaly is pending
                injected = None
                with self.lock:
                    if self.injected_anomaly:
                        injected = self.injected_anomaly
                        self.injected_anomaly = None

                for app in apps:
                    app_id = app["id"]
                    app_name = app["name"]

                    # Generate metrics
                    reading = self._generate_normal_reading(app, self.step_counter)

                    # Apply injection if matching
                    is_injected = False
                    if injected and injected.get("app_id") == app_id:
                        reading = self._apply_injected_anomaly(reading, injected.get("archetype", "cpu_spike"))
                        is_injected = True
                    elif random.random() < 0.015:  # Rare natural transient fluctuation
                        # Random mild anomaly
                        reading = self._apply_injected_anomaly(
                            reading,
                            random.choice(["cpu_spike", "network_choke", "disk_burst"])
                        )

                    # AI Autoencoder Prediction
                    pred = self.detector.predict_observation(reading)

                    top_contrib_name = pred["top_contributors"][0]["name"] if pred["top_contributors"] else ""

                    # Save metric observation to database
                    metric_record = {
                        "app_id": app_id,
                        "app_name": app_name,
                        "timestamp": now_iso,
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
                        "top_contributor": top_contrib_name
                    }
                    insert_metric_observation(metric_record)

                    # Update application health status
                    if pred["severity"] in ["Critical", "High"]:
                        app_status = "Anomalous"
                    elif pred["severity"] in ["Medium", "Low"]:
                        app_status = "Warning"
                    else:
                        app_status = "Healthy"

                    update_application_status(
                        app_id=app_id,
                        status=app_status,
                        cpu=reading["cpu_utilization"],
                        memory=reading["memory_utilization"],
                        response_time=reading["response_time"],
                        error_rate=reading["error_rate"],
                        score=pred["anomaly_score"],
                        timestamp=now_iso
                    )

                    # Incident generation
                    if pred["is_anomaly"] and pred["severity"] in ["Medium", "High", "Critical"]:
                        last_incident_time = self.app_incident_cooldown.get(app_id, 0)
                        # 60s cooldown per app to avoid flooding duplicate records
                        if (time.time() - last_incident_time) > 60.0 or is_injected:
                            self.app_incident_cooldown[app_id] = time.time()
                            expl = generate_incident_explanation(app_name, pred, reading)

                            inc_id = f"INC-{app_id.replace('app-', '').upper()}-{uuid.uuid4().hex[:6].upper()}"
                            incident = {
                                "id": inc_id,
                                "app_id": app_id,
                                "app_name": app_name,
                                "title": f"[{app_name}] {expl['title']}",
                                "severity": pred["severity"],
                                "status": "ACTIVE",
                                "detected_at": now_iso,
                                "mse": pred["mse"],
                                "threshold": pred["threshold"],
                                "anomaly_score": pred["anomaly_score"],
                                "root_cause": expl["title"],
                                "explanation": expl["explanation"],
                                "recommendations": expl["recommendations"],
                                "metrics_snapshot": reading
                            }
                            insert_incident(incident)

                    # Update latest telemetry cache
                    self.latest_telemetry[app_id] = {
                        "app": app,
                        "metrics": reading,
                        "prediction": pred,
                        "timestamp": now_iso
                    }

            except Exception as e:
                print(f"Error in monitoring loop: {e}")

            # Sleep for interval
            self.stop_event.wait(self.interval_seconds)
