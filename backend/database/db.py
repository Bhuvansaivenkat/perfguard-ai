"""
Unified Database Layer for PerfGuard AI.
Supports MySQL 8.0 (primary) with automatic SQLite3 fallback.
Stores applications, real-time metric observations, incidents, datasets, and models.
"""

from typing import List, Dict, Any, Optional
import sqlite3
import json
import os
import datetime

# Try importing pymysql for MySQL support
try:
    import pymysql
    import pymysql.cursors
    HAS_PYMYSQL = True
except ImportError:
    HAS_PYMYSQL = False

# MySQL Configuration
MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3308"))
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "perfguard_db")

# SQLite Fallback Configuration
DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "perfguard.db")

ACTIVE_DB_TYPE = "Unknown"


class DBRow(dict):
    """Row object that supports both dict key lookup (row['id']) and tuple index lookup (row[0])."""
    def __init__(self, data_dict, tuple_keys):
        super().__init__(data_dict)
        self._keys = tuple_keys

    def __getitem__(self, item):
        if isinstance(item, int):
            return super().__getitem__(self._keys[item])
        return super().__getitem__(item)


class MySQLCursorWrapper:
    """Wraps PyMySQL cursor to seamlessly accept SQLite-style queries with ? placeholders."""
    def __init__(self, cursor):
        self._cursor = cursor

    def _adapt_query(self, query: str) -> str:
        q = query.replace("?", "%s")
        q = q.replace("INSERT OR REPLACE INTO", "REPLACE INTO")
        q = q.replace("AUTOINCREMENT", "AUTO_INCREMENT")
        return q

    def execute(self, query: str, params=None):
        q = self._adapt_query(query)
        if params is not None:
            return self._cursor.execute(q, params)
        return self._cursor.execute(q)

    def executemany(self, query: str, seq_of_params):
        q = self._adapt_query(query)
        return self._cursor.executemany(q, seq_of_params)

    def fetchone(self):
        row = self._cursor.fetchone()
        if not row:
            return None
        return DBRow(row, list(row.keys()))

    def fetchall(self):
        rows = self._cursor.fetchall()
        return [DBRow(r, list(r.keys())) for r in rows]

    @property
    def rowcount(self):
        return self._cursor.rowcount

    def close(self):
        return self._cursor.close()


class MySQLConnectionWrapper:
    """Wraps PyMySQL connection to mirror sqlite3 connection interface."""
    def __init__(self, conn):
        self._conn = conn

    def cursor(self):
        return MySQLCursorWrapper(self._conn.cursor())

    def commit(self):
        return self._conn.commit()

    def rollback(self):
        return self._conn.rollback()

    def close(self):
        return self._conn.close()


def test_mysql_connection() -> bool:
    """Test if local MySQL server is reachable with configured credentials."""
    if not HAS_PYMYSQL:
        return False
    try:
        conn = pymysql.connect(
            host=MYSQL_HOST,
            port=MYSQL_PORT,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD,
            connect_timeout=2
        )
        with conn.cursor() as cur:
            cur.execute(f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}`")
        conn.close()
        return True
    except Exception as e:
        return False


def get_connection():
    """
    Returns an active database connection.
    Prefers MySQL (port 3308, user root, db perfguard_db).
    Automatically falls back to local SQLite if MySQL is unavailable.
    """
    global ACTIVE_DB_TYPE
    if HAS_PYMYSQL and test_mysql_connection():
        try:
            raw_conn = pymysql.connect(
                host=MYSQL_HOST,
                port=MYSQL_PORT,
                user=MYSQL_USER,
                password=MYSQL_PASSWORD,
                database=MYSQL_DATABASE,
                cursorclass=pymysql.cursors.DictCursor,
                autocommit=True
            )
            ACTIVE_DB_TYPE = "MySQL"
            return MySQLConnectionWrapper(raw_conn)
        except Exception:
            pass

    # Fallback to SQLite
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    ACTIVE_DB_TYPE = "SQLite"
    return conn


def get_db_info() -> Dict[str, Any]:
    """Returns metadata about the active database engine."""
    return {
        "engine": ACTIVE_DB_TYPE,
        "mysql_configured": {
            "host": MYSQL_HOST,
            "port": MYSQL_PORT,
            "user": MYSQL_USER,
            "database": MYSQL_DATABASE
        },
        "sqlite_path": DB_PATH
    }


def init_db():
    """Initializes tables and indexes across active database."""
    conn = get_connection()
    cursor = conn.cursor()

    if ACTIVE_DB_TYPE == "MySQL":
        print(f"[PerfGuard Database] Initializing MySQL tables on {MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            tier VARCHAR(64) DEFAULT 'Tier-1',
            status VARCHAR(64) DEFAULT 'Healthy',
            current_cpu DOUBLE DEFAULT 25.0,
            current_memory DOUBLE DEFAULT 45.0,
            current_response_time DOUBLE DEFAULT 65.0,
            current_error_rate DOUBLE DEFAULT 0.1,
            current_score DOUBLE DEFAULT 15.0,
            last_monitored VARCHAR(64)
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS metrics_history (
            id INT AUTO_INCREMENT PRIMARY KEY,
            app_id VARCHAR(64) NOT NULL,
            app_name VARCHAR(255) NOT NULL,
            timestamp VARCHAR(64) NOT NULL,
            cpu_utilization DOUBLE,
            memory_utilization DOUBLE,
            response_time DOUBLE,
            request_rate DOUBLE,
            error_rate DOUBLE,
            network_latency DOUBLE,
            disk_io DOUBLE,
            mse DOUBLE,
            threshold DOUBLE,
            anomaly_score DOUBLE,
            severity VARCHAR(32),
            is_anomaly INT,
            top_contributor VARCHAR(255),
            INDEX idx_metrics_app_time (app_id, timestamp),
            INDEX idx_metrics_time (timestamp)
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS incidents (
            id VARCHAR(64) PRIMARY KEY,
            app_id VARCHAR(64) NOT NULL,
            app_name VARCHAR(255) NOT NULL,
            title VARCHAR(255) NOT NULL,
            severity VARCHAR(32) NOT NULL,
            status VARCHAR(32) DEFAULT 'ACTIVE',
            detected_at VARCHAR(64) NOT NULL,
            resolved_at VARCHAR(64),
            mse DOUBLE,
            threshold DOUBLE,
            anomaly_score DOUBLE,
            root_cause TEXT,
            explanation TEXT,
            recommendations TEXT,
            metrics_snapshot TEXT
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS datasets (
            id VARCHAR(64) PRIMARY KEY,
            filename VARCHAR(255) NOT NULL,
            original_name VARCHAR(255) NOT NULL,
            row_count INT DEFAULT 0,
            created_at VARCHAR(64) NOT NULL,
            file_path VARCHAR(500) NOT NULL,
            status VARCHAR(64) DEFAULT 'Ready',
            description TEXT
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS model_metadata (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            model_type VARCHAR(255) DEFAULT 'PyTorch Deep Autoencoder',
            trained_at VARCHAR(64) NOT NULL,
            num_samples INT DEFAULT 0,
            epochs INT DEFAULT 40,
            train_loss DOUBLE DEFAULT 0.0,
            val_loss DOUBLE DEFAULT 0.0,
            threshold DOUBLE DEFAULT 0.35,
            percentile DOUBLE DEFAULT 95.0,
            is_active INT DEFAULT 1,
            file_path VARCHAR(500)
        )
        """)
    else:
        print(f"[PerfGuard Database] Initializing SQLite tables at {DB_PATH}...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            tier TEXT DEFAULT 'Tier-1',
            status TEXT DEFAULT 'Healthy',
            current_cpu REAL DEFAULT 25.0,
            current_memory REAL DEFAULT 45.0,
            current_response_time REAL DEFAULT 65.0,
            current_error_rate REAL DEFAULT 0.1,
            current_score REAL DEFAULT 15.0,
            last_monitored TEXT
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS metrics_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            app_id TEXT NOT NULL,
            app_name TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            cpu_utilization REAL,
            memory_utilization REAL,
            response_time REAL,
            request_rate REAL,
            error_rate REAL,
            network_latency REAL,
            disk_io REAL,
            mse REAL,
            threshold REAL,
            anomaly_score REAL,
            severity TEXT,
            is_anomaly INTEGER,
            top_contributor TEXT
        )
        """)

        cursor.execute("CREATE INDEX IF NOT EXISTS idx_metrics_app_time ON metrics_history(app_id, timestamp)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_metrics_time ON metrics_history(timestamp)")

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS incidents (
            id TEXT PRIMARY KEY,
            app_id TEXT NOT NULL,
            app_name TEXT NOT NULL,
            title TEXT NOT NULL,
            severity TEXT NOT NULL,
            status TEXT DEFAULT 'ACTIVE',
            detected_at TEXT NOT NULL,
            resolved_at TEXT,
            mse REAL,
            threshold REAL,
            anomaly_score REAL,
            root_cause TEXT,
            explanation TEXT,
            recommendations TEXT,
            metrics_snapshot TEXT
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS datasets (
            id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            original_name TEXT NOT NULL,
            row_count INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            file_path TEXT NOT NULL,
            status TEXT DEFAULT 'Ready',
            description TEXT
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS model_metadata (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            model_type TEXT DEFAULT 'PyTorch Deep Autoencoder',
            trained_at TEXT NOT NULL,
            num_samples INTEGER DEFAULT 0,
            epochs INTEGER DEFAULT 40,
            train_loss REAL DEFAULT 0.0,
            val_loss REAL DEFAULT 0.0,
            threshold REAL DEFAULT 0.35,
            percentile REAL DEFAULT 95.0,
            is_active INTEGER DEFAULT 1,
            file_path TEXT
        )
        """)

    # Seed default applications if empty
    cursor.execute("SELECT COUNT(*) FROM applications")
    if cursor.fetchone()[0] == 0:
        default_apps = [
            ("app-payment", "Payment Gateway", "Processes credit cards, UPI, and instant settlement flows", "Tier-0 Critical", "Healthy", 32.4, 52.1, 78.5, 0.08, 18.2),
            ("app-auth", "Authentication Service", "OAuth2/OIDC token generation and session verification", "Tier-1 High", "Healthy", 24.1, 41.5, 42.0, 0.02, 12.0),
            ("app-ecommerce", "E-Commerce API", "Product catalog search, cart mutations, and checkout APIs", "Tier-1 High", "Healthy", 38.6, 58.2, 95.2, 0.15, 22.4),
            ("app-database", "Database Service", "High-throughput PostgreSQL cluster with caching layer", "Tier-0 Critical", "Healthy", 42.0, 64.8, 28.4, 0.01, 14.8),
            ("app-user-mgmt", "User Management Service", "User preferences, profiles, and organization hierarchy", "Tier-2 Standard", "Healthy", 18.5, 36.2, 54.1, 0.04, 9.5),
        ]
        now_str = datetime.datetime.now().isoformat()
        cursor.executemany("""
        INSERT INTO applications (id, name, description, tier, status, current_cpu, current_memory, current_response_time, current_error_rate, current_score, last_monitored)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, [(app[0], app[1], app[2], app[3], app[4], app[5], app[6], app[7], app[8], app[9], now_str) for app in default_apps])

    conn.commit()
    conn.close()
    print(f"[PerfGuard Database] Connected successfully to {ACTIVE_DB_TYPE}!")


# Application operations
def get_all_applications() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM applications ORDER BY name ASC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def update_application_status(
    app_id: str,
    status: str,
    cpu: float,
    memory: float,
    response_time: float,
    error_rate: float,
    score: float,
    timestamp: str
):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    UPDATE applications
    SET status = ?, current_cpu = ?, current_memory = ?, current_response_time = ?,
        current_error_rate = ?, current_score = ?, last_monitored = ?
    WHERE id = ?
    """, (status, cpu, memory, response_time, error_rate, score, timestamp, app_id))
    conn.commit()
    conn.close()


# Metrics operations
def insert_metric_observation(record: Dict[str, Any]):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO metrics_history (
        app_id, app_name, timestamp, cpu_utilization, memory_utilization,
        response_time, request_rate, error_rate, network_latency, disk_io,
        mse, threshold, anomaly_score, severity, is_anomaly, top_contributor
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        record["app_id"],
        record["app_name"],
        record["timestamp"],
        record["cpu_utilization"],
        record["memory_utilization"],
        record["response_time"],
        record["request_rate"],
        record["error_rate"],
        record["network_latency"],
        record["disk_io"],
        record["mse"],
        record["threshold"],
        record["anomaly_score"],
        record["severity"],
        1 if record["is_anomaly"] else 0,
        record.get("top_contributor", "")
    ))
    conn.commit()
    conn.close()


def get_recent_metrics(app_id: Optional[str] = None, limit: int = 60) -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    if app_id and app_id != "all":
        cursor.execute("""
        SELECT * FROM metrics_history
        WHERE app_id = ?
        ORDER BY id DESC LIMIT ?
        """, (app_id, limit))
    else:
        cursor.execute("""
        SELECT * FROM metrics_history
        ORDER BY id DESC LIMIT ?
        """, (limit,))
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return list(reversed(rows))


# Incidents operations
def insert_incident(incident: Dict[str, Any]):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO incidents (
        id, app_id, app_name, title, severity, status, detected_at,
        resolved_at, mse, threshold, anomaly_score, root_cause,
        explanation, recommendations, metrics_snapshot
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        incident["id"],
        incident["app_id"],
        incident["app_name"],
        incident["title"],
        incident["severity"],
        incident.get("status", "ACTIVE"),
        incident["detected_at"],
        incident.get("resolved_at"),
        incident.get("mse", 0.0),
        incident.get("threshold", 0.0),
        incident.get("anomaly_score", 0.0),
        incident.get("root_cause", ""),
        incident.get("explanation", ""),
        json.dumps(incident.get("recommendations", [])),
        json.dumps(incident.get("metrics_snapshot", {}))
    ))
    conn.commit()
    conn.close()


def get_incidents(
    severity: Optional[str] = None,
    status: Optional[str] = None,
    app_id: Optional[str] = None,
    limit: int = 100
) -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM incidents WHERE 1=1"
    params = []

    if severity and severity != "ALL":
        query += " AND severity = ?"
        params.append(severity)
    if status and status != "ALL":
        query += " AND status = ?"
        params.append(status)
    if app_id and app_id != "all":
        query += " AND app_id = ?"
        params.append(app_id)

    query += " ORDER BY detected_at DESC LIMIT ?"
    params.append(limit)

    cursor.execute(query, params)
    rows = []
    for r in cursor.fetchall():
        d = dict(r)
        try:
            d["recommendations"] = json.loads(d.get("recommendations") or "[]")
        except Exception:
            d["recommendations"] = []
        try:
            d["metrics_snapshot"] = json.loads(d.get("metrics_snapshot") or "{}")
        except Exception:
            d["metrics_snapshot"] = {}
        rows.append(d)

    conn.close()
    return rows


def update_incident_status(incident_id: str, new_status: str) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    resolved_at = datetime.datetime.now().isoformat() if new_status == "RESOLVED" else None
    cursor.execute("""
    UPDATE incidents
    SET status = ?, resolved_at = COALESCE(?, resolved_at)
    WHERE id = ?
    """, (new_status, resolved_at, incident_id))
    affected = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return affected


# Overview statistics
def get_dashboard_summary() -> Dict[str, Any]:
    conn = get_connection()
    cursor = conn.cursor()

    # Apps count
    cursor.execute("SELECT COUNT(*) FROM applications")
    total_apps = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM applications WHERE status = 'Healthy'")
    healthy_apps = cursor.fetchone()[0]

    anomalous_apps = total_apps - healthy_apps

    # Incidents count
    cursor.execute("SELECT COUNT(*) FROM incidents")
    total_anomalies = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM incidents WHERE status = 'ACTIVE'")
    active_incidents = cursor.fetchone()[0]

    # Overall system health: calculated from healthy ratio and average score
    if total_apps > 0:
        health_pct = round((healthy_apps / total_apps) * 100.0, 1)
    else:
        health_pct = 100.0

    # Recent incidents
    cursor.execute("SELECT * FROM incidents ORDER BY detected_at DESC LIMIT 5")
    recent_incidents = []
    for r in cursor.fetchall():
        d = dict(r)
        try:
            d["recommendations"] = json.loads(d.get("recommendations") or "[]")
        except Exception:
            d["recommendations"] = []
        recent_incidents.append(d)

    conn.close()

    return {
        "total_applications": total_apps,
        "healthy_applications": healthy_apps,
        "anomalous_applications": anomalous_apps,
        "total_detected_anomalies": total_anomalies,
        "active_incidents": active_incidents,
        "system_health_percentage": health_pct,
        "recent_incidents": recent_incidents,
        "database_engine": ACTIVE_DB_TYPE
    }
