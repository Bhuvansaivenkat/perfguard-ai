# PerfGuard AI – Application Performance Anomaly Detection System

**PerfGuard AI** is a real-time application performance monitoring (APM) and anomaly detection system developed using **PyTorch**, **FastAPI**, and **React**. 

Traditional monitoring relies on static, manually configured thresholds (e.g., alert if CPU > 80%). In modern distributed systems, static rules either trigger false alarms during normal peak traffic or miss subtle degradations like memory leaks, thread starvation, and cascading dependency failures. PerfGuard AI addresses this by training an **unsupervised Deep Autoencoder neural network** on historical normal operational telemetry to learn normal correlation patterns and automatically flag out-of-distribution performance states.

---

## 1. System Architecture

```
                 [Incoming Telemetry (7 Metrics)]
             (CPU, Memory, Latency, Req Rate, Error Rate, Net, Disk)
                                │
                                ▼
                   [StandardScaler Normalization]
                                │
                                ▼
           ┌───────────────────────────────────────────┐
           │     ENCODER (Compressive Reduction)       │
           │  Linear(7 -> 16) + BatchNorm + LeakyReLU  │
           │  Linear(16 -> 8) + BatchNorm + LeakyReLU  │
           │  Linear(8 -> 3)                           │
           └─────────────────────┬─────────────────────┘
                                 │
                                 ▼
                   [3D Latent Bottleneck Manifold]
               (Compressed normal correlation space)
                                 │
                                 ▼
           ┌───────────────────────────────────────────┐
           │     DECODER (Reconstruction Network)      │
           │  Linear(3 -> 8)  + BatchNorm + LeakyReLU  │
           │  Linear(8 -> 16) + BatchNorm + LeakyReLU  │
           │  Linear(16 -> 7)                          │
           └─────────────────────┬─────────────────────┘
                                 │
                                 ▼
                     [Reconstructed Telemetry]
                                 │
                                 ▼
                   [Reconstruction MSE Error]
                   MSE = (1/7) * sum( (x - x̂)^2 )
                                 │
                 ┌───────────────┴───────────────┐
                 ▼                               ▼
          MSE <= Threshold                MSE > Threshold
             [Normal]                        [Anomaly]
        (Score: 0 to 49.9)             (Score: 50 to 100)
                                                 │
                                                 ▼
                                     [Feature Attribution (%)]
                                     [Diagnostic Rule Matching]
                                     [Incident Log Entry]
```

---

## 2. Monitored Telemetry Parameters

The system monitors seven key application performance metrics:

1. **CPU Utilization (%)**: Processor usage across service worker threads.
2. **Memory Utilization (%)**: Resident memory consumption.
3. **Response Time (ms)**: End-to-end request latency (P99 roundtrip).
4. **Request Rate (req/s)**: Inbound request throughput.
5. **HTTP Error Rate (%)**: Percentage of failed 5xx HTTP responses.
6. **Network Latency (ms)**: Network queue and packet transit latency.
7. **Disk I/O (MB/s)**: Storage read/write throughput.

---

## 3. Anomaly Detection Methodology

### A. Autoencoder Architecture
- **Input Dimension**: 7
- **Layers**: 7 $\to$ 16 $\to$ 8 $\to$ 3 (Latent Bottleneck) $\to$ 8 $\to$ 16 $\to$ 7
- **Activations**: LeakyReLU ($\alpha = 0.1$) with Batch Normalization for gradient stability.
- **Optimizer**: AdamW with learning rate scheduler.

### B. Dynamic Statistical Thresholding
Rather than setting arbitrary static limits, the system evaluates the reconstruction Mean Squared Error across normal training samples:
$$\text{MSE}(x) = \frac{1}{D} \sum_{j=1}^{D} (x_j - \hat{x}_j)^2$$
The anomaly threshold $\tau$ is established as the **95th percentile** of reconstruction errors on normal baseline data:
$$\tau = P_{95}(\{\text{MSE}_i\}_{i=1}^N)$$

### C. Feature Error Attribution
When an observation exceeds $\tau$, the system calculates the per-metric error contribution:
$$c_j = \frac{(x_j - \hat{x}_j)^2}{\sum_{k=1}^D (x_k - \hat{x}_k)^2} \times 100\%$$
This explains exactly which metric (e.g., Latency, CPU, or Error Rate) caused the anomaly.

---

## 4. Technology Stack

- **Machine Learning**: PyTorch 2.14, Scikit-learn, NumPy, Pandas
- **Backend API**: Python 3.13, FastAPI, Uvicorn, Pydantic v2
- **Frontend Dashboard**: React 19, Tailwind CSS v4, Recharts, Lucide React
- **Persistence**: SQLite3 database (`backend/data/perfguard.db`)

---

## 5. Running the Project Locally

### Option 1: One-Click Launcher (Windows)
Double-click **`start_perfguard.bat`** in the project root. This starts the backend API, the frontend dev server, and opens `http://localhost:5173` in your default browser.

### Option 2: Manual Start
**Terminal 1 (Backend API):**
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 (Frontend Dashboard):**
```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Navigate to **`http://localhost:5173`** in your browser.

---

## 6. Project Structure

```
d:\Gen-AI proj\
├── backend\
│   ├── data\
│   │   ├── models\active_model\       # Saved PyTorch weights & scaler
│   │   ├── perfguard.db               # SQLite database
│   │   └── sample_performance_metrics.csv # 1,600 telemetry records
│   ├── database\
│   │   └── db.py                      # Database schema and queries
│   ├── ml\
│   │   ├── autoencoder.py             # PyTorch Autoencoder implementation
│   │   ├── data_processor.py          # Data scaling & validation
│   │   └── sample_generator.py        # Telemetry dataset generator
│   ├── services\
│   │   ├── explainer.py               # Diagnostic rule-matching engine
│   │   └── monitor_service.py         # Real-time background simulator
│   ├── init_system.py                 # Setup & training script
│   └── main.py                        # FastAPI REST API routes
├── frontend\
│   ├── src\
│   │   ├── components\                # Header, Sidebar, StatCard, Modals
│   │   ├── pages\                     # Overview, Services, Metrics, Sandbox, Incidents, Datasets, Training, Settings
│   │   ├── App.jsx                    # Root component & polling
│   │   └── main.jsx                   # Entry point
│   ├── package.json
│   └── vite.config.js
├── README.md                          # Documentation
├── requirements.txt                   # Python dependencies
├── setup_project.bat                  # One-time installation script
└── start_perfguard.bat                # One-click launcher
```
