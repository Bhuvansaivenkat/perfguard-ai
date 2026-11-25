"""
Sample Dataset Generator for PerfGuard AI.
Generates realistic multi-metric application telemetry with diurnal patterns,
natural noise, realistic inter-metric correlations, and simulated failure patterns.
"""

from typing import Optional
import datetime
import numpy as np
import pandas as pd
from .data_processor import METRIC_KEYS


def generate_telemetry_dataset(
    n_samples: int = 1500,
    anomaly_ratio: float = 0.05,
    seed: int = 42,
    output_path: Optional[str] = None
) -> pd.DataFrame:
    """
    Generates a realistic time-series dataset of 7 application performance metrics:
    - CPU Utilization (%)
    - Memory Utilization (%)
    - Response Time (ms)
    - Request Rate (req/sec)
    - Error Rate (%)
    - Network Latency (ms)
    - Disk I/O (MB/s)
    """
    np.random.seed(seed)

    # Base timestamps (every 60 seconds)
    start_time = datetime.datetime.now() - datetime.timedelta(minutes=n_samples)
    timestamps = [start_time + datetime.timedelta(minutes=i) for i in range(n_samples)]

    # Time-of-day diurnal curve (24-hour cycle)
    t = np.linspace(0, 4 * np.pi, n_samples)
    diurnal = 0.5 * (1 + np.sin(t - np.pi / 2))  # 0.0 to 1.0 peak cycle

    # 1. Normal correlated metrics
    # Request rate drives CPU and moderate response time
    request_rate = 180 + diurnal * 220 + np.random.normal(0, 15, n_samples)
    request_rate = np.clip(request_rate, 80, 500)

    # Normal CPU correlates with request rate (25% - 55%)
    cpu = 20 + (request_rate / 500.0) * 32 + np.random.normal(0, 3.5, n_samples)
    cpu = np.clip(cpu, 15, 65)

    # Normal Memory: steady baseline with slow gradual drift and periodic GC drops
    mem_base = 45 + 5 * np.sin(t * 0.5)
    memory = mem_base + (cpu / 100.0) * 8 + np.random.normal(0, 2.0, n_samples)
    memory = np.clip(memory, 30, 68)

    # Normal Response Time: slight non-linear load curve (45ms - 130ms)
    response_time = 45 + (request_rate / 500.0) ** 1.5 * 55 + np.random.normal(0, 6.0, n_samples)
    response_time = np.clip(response_time, 35, 180)

    # Normal Error Rate: very low baseline 0.05% - 0.4%
    error_rate = 0.10 + np.random.exponential(0.08, n_samples)
    error_rate = np.clip(error_rate, 0.01, 1.1)

    # Normal Network Latency: 8 - 24 ms
    network_latency = 12 + 6 * (request_rate / 500.0) + np.random.normal(0, 2.5, n_samples)
    network_latency = np.clip(network_latency, 5, 30)

    # Normal Disk I/O: 12 - 45 MB/s
    disk_io = 15 + 20 * (request_rate / 500.0) + np.random.normal(0, 4.0, n_samples)
    disk_io = np.clip(disk_io, 8, 55)

    is_anomaly_label = np.zeros(n_samples, dtype=int)
    anomaly_types = ["None"] * n_samples

    # 2. Inject specific realistic anomaly archetypes
    n_anomalies = int(n_samples * anomaly_ratio)
    anomaly_indices = np.random.choice(range(200, n_samples - 50), size=n_anomalies, replace=False)

    for idx in anomaly_indices:
        is_anomaly_label[idx] = 1
        archetype = np.random.choice([
            "thread_pool_exhaustion",
            "memory_leak",
            "downstream_dependency_failure",
            "network_transit_choke",
            "database_unindexed_io_storm"
        ])
        anomaly_types[idx] = archetype

        if archetype == "thread_pool_exhaustion":
            # High CPU, extreme Response Time, moderate error rate
            cpu[idx] = np.random.uniform(88.0, 98.5)
            response_time[idx] = np.random.uniform(1200.0, 3400.0)
            request_rate[idx] = np.random.uniform(500.0, 850.0)
            error_rate[idx] = np.random.uniform(3.5, 12.0)

        elif archetype == "memory_leak":
            # Extreme memory, high disk I/O (swapping), elevated response time
            memory[idx] = np.random.uniform(92.0, 99.2)
            disk_io[idx] = np.random.uniform(180.0, 360.0)
            response_time[idx] = np.random.uniform(650.0, 1800.0)
            cpu[idx] = np.random.uniform(70.0, 88.0)

        elif archetype == "downstream_dependency_failure":
            # Spiking error rate, high response time, but CPU remains normal/low
            error_rate[idx] = np.random.uniform(22.0, 58.0)
            response_time[idx] = np.random.uniform(2000.0, 4500.0)
            cpu[idx] = np.random.uniform(25.0, 45.0)

        elif archetype == "network_transit_choke":
            # Spiking network latency, cascading to response time
            network_latency[idx] = np.random.uniform(180.0, 480.0)
            response_time[idx] = np.random.uniform(800.0, 2200.0)

        elif archetype == "database_unindexed_io_storm":
            # Huge disk I/O, high CPU, high response time
            disk_io[idx] = np.random.uniform(240.0, 520.0)
            cpu[idx] = np.random.uniform(85.0, 96.0)
            response_time[idx] = np.random.uniform(900.0, 2600.0)

    # Build DataFrame
    df = pd.DataFrame({
        "timestamp": [ts.isoformat() for ts in timestamps],
        "cpu_utilization": np.round(cpu, 2),
        "memory_utilization": np.round(memory, 2),
        "response_time": np.round(response_time, 2),
        "request_rate": np.round(request_rate, 2),
        "error_rate": np.round(error_rate, 2),
        "network_latency": np.round(network_latency, 2),
        "disk_io": np.round(disk_io, 2),
        "is_anomaly": is_anomaly_label,
        "anomaly_type": anomaly_types
    })

    if output_path:
        df.to_csv(output_path, index=False)

    return df


if __name__ == "__main__":
    generate_telemetry_dataset(1500, output_path="sample_dataset.csv")
