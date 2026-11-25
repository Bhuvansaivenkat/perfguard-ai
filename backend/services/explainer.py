"""
Incident Diagnostic and Root Cause Analysis Module.
Analyzes Autoencoder reconstruction error contributions and maps them
to realistic operational performance issues.
"""

from typing import Dict, Any, List


def generate_incident_explanation(
    app_name: str,
    prediction_result: Dict[str, Any],
    metrics_snapshot: Dict[str, float]
) -> Dict[str, Any]:
    """
    Generate clear, developer-friendly diagnostic notes based on which metrics
    deviated most from the autoencoder's learned normal baseline.
    """
    top_contributors = prediction_result.get("top_contributors", [])
    anomaly_score = prediction_result.get("anomaly_score", 0.0)
    severity = prediction_result.get("severity", "Medium")
    mse = prediction_result.get("mse", 0.0)
    threshold = prediction_result.get("threshold", 0.0)

    primary = top_contributors[0] if len(top_contributors) > 0 else None
    secondary = top_contributors[1] if len(top_contributors) > 1 else None

    cpu = metrics_snapshot.get("cpu_utilization", 0.0)
    mem = metrics_snapshot.get("memory_utilization", 0.0)
    resp = metrics_snapshot.get("response_time", 0.0)
    req = metrics_snapshot.get("request_rate", 0.0)
    err = metrics_snapshot.get("error_rate", 0.0)
    net = metrics_snapshot.get("network_latency", 0.0)
    disk = metrics_snapshot.get("disk_io", 0.0)

    # 1. High CPU + High Latency
    if resp > 500.0 and cpu > 75.0:
        title = "CPU Saturation & High Latency"
        probable_causes = [
            {"cause": "Thread pool or worker exhaustion under high computational load", "likelihood": "75%"},
            {"cause": "Heavy unoptimized query or long-running processing loop", "likelihood": "60%"},
            {"cause": "JVM / runtime garbage collection pause", "likelihood": "40%"}
        ]
        actions = [
            "Check server thread dumps or container process list for stuck workers.",
            "Scale horizontal service instances or increase container CPU limits.",
            "Inspect slow database queries and add caching for repeated lookups.",
            "Temporarily enable rate limiting to protect downstream services."
        ]
        explanation = (
            f"Latency on {app_name} spiked to {resp:,.0f} ms while CPU utilization reached {cpu:.1f}%. "
            f"This pattern typically indicates worker threads are blocked or compute resources are saturated. "
            f"Response time contributed {primary['contribution_pct']}% of the model's reconstruction error."
        )

    # 2. High Memory + High Disk (Swapping / Leak)
    elif mem > 85.0 and disk > 100.0:
        title = "Memory Exhaustion & Swap Activity"
        probable_causes = [
            {"cause": "Application memory leak or uncollected object cache", "likelihood": "80%"},
            {"cause": "OS paging/swapping to disk due to low available RAM", "likelihood": "70%"},
            {"cause": "Large in-memory payload buffering without stream processing", "likelihood": "50%"}
        ]
        actions = [
            "Take a heap dump of the process to identify leaking object instances.",
            "Restart affected service pod or instance to recover free memory.",
            "Review recent application code changes for unclosed connections or unbounded maps.",
            "Increase memory limits or tune garbage collection settings."
        ]
        explanation = (
            f"Memory on {app_name} reached {mem:.1f}% with elevated disk I/O at {disk:.0f} MB/s. "
            f"This usually points to memory exhaustion leading to disk swapping or aggressive GC thrashing. "
            f"Memory contributed {primary['contribution_pct']}% of the reconstruction error."
        )

    # 3. High Error Rate
    elif err > 2.0:
        title = "Elevated HTTP Error Rate"
        probable_causes = [
            {"cause": "Downstream service timeout or database connection failure", "likelihood": "85%"},
            {"cause": "Database connection pool exhausted (HTTP 500 / 504 errors)", "likelihood": "70%"},
            {"cause": "Invalid configuration or failed deployment health check", "likelihood": "50%"}
        ]
        actions = [
            "Check application error logs for HTTP 5xx exceptions and stack traces.",
            "Verify database connection pool capacity and health.",
            "Test network reachability to external payment/auth APIs.",
            "Check if circuit breaker tripped on any downstream dependency."
        ]
        explanation = (
            f"Error rate on {app_name} jumped to {err:.1f}% (normal baseline < 1%). "
            f"Average latency is {resp:,.0f} ms. This usually means downstream calls or database connections "
            f"are timing out or returning 500 errors. Error rate contributed {primary['contribution_pct']}% of the error."
        )

    # 4. High Network Latency
    elif net > 80.0:
        title = "Network Latency Bottleneck"
        probable_causes = [
            {"cause": "Virtual network interface bandwidth throttling or cloud packet queue drops", "likelihood": "75%"},
            {"cause": "Cross-zone / cross-region routing delay", "likelihood": "65%"},
            {"cause": "DNS resolution lag or TCP retransmission bursts", "likelihood": "45%"}
        ]
        actions = [
            "Verify VPC network throughput and packet drop statistics.",
            "Check latency to local and cross-zone dependencies.",
            "Ensure connection pooling (keep-alive) is enabled to avoid TCP handshake overhead."
        ]
        explanation = (
            f"Network latency on {app_name} increased to {net:.0f} ms while CPU remained at {cpu:.1f}%. "
            f"This suggests an infrastructure or network routing issue rather than internal code slowness. "
            f"Network latency accounted for {primary['contribution_pct']}% of the anomaly score."
        )

    # 5. High Disk I/O
    elif disk > 140.0:
        title = "Heavy Disk I/O Wait"
        probable_causes = [
            {"cause": "Unindexed database query triggering full-table scan", "likelihood": "80%"},
            {"cause": "Large batch export or report generation job running", "likelihood": "65%"},
            {"cause": "Excessive debug logging written to persistent disk", "likelihood": "45%"}
        ]
        actions = [
            "Inspect database query log for queries missing index coverage.",
            "Check if scheduled batch jobs or backups are running concurrently.",
            "Verify log verbosity level (set to INFO or WARN in production)."
        ]
        explanation = (
            f"Disk throughput on {app_name} reached {disk:.0f} MB/s (normal baseline ~{primary['expected']:.0f} MB/s). "
            f"This is typically caused by unindexed queries or background batch writes saturating storage."
        )

    # 6. General metric drift
    else:
        title = f"Unusual {primary['name']} Spike"
        probable_causes = [
            {"cause": f"Sudden change in {primary['name']} compared to learned normal baseline", "likelihood": "70%"},
            {"cause": "Temporary traffic burst or job execution", "likelihood": "50%"}
        ]
        actions = [
            f"Monitor {primary['name']} to see if it stabilizes automatically.",
            "Check recent server logs for any anomalies or unexpected background tasks."
        ]
        explanation = (
            f"The autoencoder flagged an unusual pattern in {app_name}. Reconstruction MSE is {mse:.4f} "
            f"(threshold: {threshold:.4f}). Primary deviation occurred in {primary['name']} "
            f"({primary['actual']:.1f} vs expected ~{primary['expected']:.1f} {primary['unit']}), "
            f"accounting for {primary['contribution_pct']}% of the error."
        )

    return {
        "title": title,
        "explanation": explanation,
        "probable_root_causes": probable_causes,
        "recommendations": actions,
        "severity": severity,
        "anomaly_score": anomaly_score,
        "confidence_note": "Rule-assisted diagnostic generated from metric reconstruction deviation."
    }
