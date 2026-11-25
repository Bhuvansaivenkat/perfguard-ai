import os
import sys
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header (pages 2+)
        if self._pageNumber > 1:
            self.drawString(40, 810, "PerfGuard: Application Performance Anomaly Detection System")
            self.drawRightString(555, 810, "Team Presentation & Viva Report")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(40, 804, 555, 804)

        # Footer (all pages)
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(40, 42, 555, 42)
        
        self.drawString(40, 30, "Confidential - Academic Project Report & Presentation Guide")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(555, 30, page_str)
        self.restoreState()


def build_pdf(filename="PerfGuard_Project_Report_and_Viva_Guide.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=46,
        bottomMargin=48
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a")
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#2563eb")
    )

    meta_style = ParagraphStyle(
        'DocMeta',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#64748b")
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#1e3a8a"),
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155")
    )

    body_bold = ParagraphStyle(
        'Body_Bold',
        parent=body_style,
        fontName='Helvetica-Bold',
        textColor=colors.HexColor("#0f172a")
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12.5,
        textColor=colors.HexColor("#1e293b")
    )

    code_style = ParagraphStyle(
        'CodeText',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor("#0f172a")
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#0f172a")
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#334155")
    )

    viva_q_style = ParagraphStyle(
        'VivaQ',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#0f172a")
    )

    viva_a_style = ParagraphStyle(
        'VivaA',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#334155")
    )

    story = []

    # Title block
    story.append(Paragraph("PerfGuard", title_style))
    story.append(Paragraph("APPLICATION PERFORMANCE & INTELLIGENT ANOMALY DETECTION SYSTEM", subtitle_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph("<b>Domain:</b> Cloud Microservices APM & Deep Learning &nbsp;|&nbsp; <b>Tech:</b> PyTorch, FastAPI, React 19, SQLite &nbsp;|&nbsp; <b>Artifact:</b> Project Report & Viva Guide", meta_style))
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#2563eb"), spaceAfter=10))

    # Executive Summary Callout
    exec_text = "<b>Executive Summary:</b> PerfGuard is an end-to-end Application Performance Monitoring (APM) and intelligent anomaly detection platform designed for microservice architectures. Traditional cloud monitoring systems (like CloudWatch and Nagios) rely on fragile static threshold rules (e.g. <i>CPU > 80%</i>) that fail to catch correlated deadlocks or generate alert fatigue during expected peaks. PerfGuard uses an <b>Unsupervised Deep Autoencoder Neural Network</b> (7 &#8594; 16 &#8594; 8 &#8594; 3 &#8594; 8 &#8594; 16 &#8594; 7) to continuously learn multivariate correlation baselines across 7 real-time telemetry metrics. Deviations are flagged in under 2 seconds, mapped to root-cause metrics via feature attribution, and auto-populated into actionable SRE incident tickets."
    exec_table = Table([[Paragraph(exec_text, callout_style)]], colWidths=[515])
    exec_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#eff6ff")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#bfdbfe")),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(exec_table)
    story.append(Spacer(1, 10))

    # Section 1: 10-Minute Presentation Plan
    story.append(Paragraph("1. 10-Minute Team Presentation Strategy", h1_style))
    story.append(Paragraph("This structured breakdown ensures the presentation is completed cleanly in 10 minutes with clear roles for team members:", body_style))
    story.append(Spacer(1, 4))

    plan_data = [
        [Paragraph("Time Slot", table_header_style), Paragraph("Presentation Phase", table_header_style), Paragraph("Key Points to Deliver to Sir", table_header_style), Paragraph("Speaker", table_header_style)],
        [Paragraph("<b>0:00 - 2:00</b>", table_cell_style), Paragraph("<b>1. Concept & Problem</b>", table_cell_style), Paragraph("What is PerfGuard? Why traditional static threshold alerting fails. Need for unsupervised ML.", table_cell_style), Paragraph("Speaker 1", table_cell_style)],
        [Paragraph("<b>2:00 - 4:00</b>", table_cell_style), Paragraph("<b>2. Em & Endhuku Use Chesaru?</b>", table_cell_style), Paragraph("Tech stack choices: PyTorch, FastAPI, React 19, SQLite. Why each was selected over alternatives.", table_cell_style), Paragraph("Speaker 1 / 2", table_cell_style)],
        [Paragraph("<b>4:00 - 6:30</b>", table_cell_style), Paragraph("<b>3. Calculation & Code</b>", table_cell_style), Paragraph("Code walkthrough in <code>autoencoder.py</code>: Normalization, 3D bottleneck, MSE loss, 95th percentile threshold (0.4419), and feature attribution.", table_cell_style), Paragraph("Speaker 2", table_cell_style)],
        [Paragraph("<b>6:30 - 8:30</b>", table_cell_style), Paragraph("<b>4. Output & Live Demo</b>", table_cell_style), Paragraph("Live walkthrough of <code>http://localhost:5173</code>: Injecting a live Memory Leak, red glowing anomaly dots, gauge meter, and automated incident generation.", table_cell_style), Paragraph("Speaker 3", table_cell_style)],
        [Paragraph("<b>8:30 - 10:00</b>", table_cell_style), Paragraph("<b>5. Viva Defense & Q&A</b>", table_cell_style), Paragraph("Highlighting key advantages: Unsupervised, Multivariate, Explainable. Answering Sir's questions.", table_cell_style), Paragraph("All Members", table_cell_style)],
    ]
    t_plan = Table(plan_data, colWidths=[65, 110, 260, 80])
    t_plan.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_plan)
    story.append(Spacer(1, 10))

    # Section 2: Em Use Chesaru & Endhuku Use Chesaru
    story.append(Paragraph("2. Em Use Chesaru? & Endhuku Use Chesaru? (Tools & Justification)", h1_style))
    tech_data = [
        [Paragraph("Technology", table_header_style), Paragraph("Em Use Chesaru? (Role in Project)", table_header_style), Paragraph("Endhuku Use Chesaru? (Why Chosen)", table_header_style)],
        [Paragraph("<b>PyTorch<br/>(torch.nn)</b>", table_cell_style), Paragraph("Implements the Deep Autoencoder (7 &#8594; 16 &#8594; 8 &#8594; 3 &#8594; 8 &#8594; 16 &#8594; 7) with LeakyReLU activations and BatchNorm.", table_cell_style), Paragraph("<b>Unsupervised Learning:</b> Real microservices rarely have pre-labeled crash data. Autoencoders learn normal baseline health and detect novel anomalies without manual labels.", table_cell_style)],
        [Paragraph("<b>FastAPI +<br/>Uvicorn</b>", table_cell_style), Paragraph("Python asynchronous backend REST server listening on <code>http://127.0.0.1:8000</code>.", table_cell_style), Paragraph("<b>Sub-Millisecond Speed:</b> Telemetry updates every 2 seconds. FastAPI handles non-blocking async operations seamlessly and automatically generates interactive Swagger API docs (<code>/docs</code>).", table_cell_style)],
        [Paragraph("<b>React 19 +<br/>Vite + Tailwind</b>", table_cell_style), Paragraph("High-performance web dashboard running on <code>http://localhost:5173</code> across 8 modules.", table_cell_style), Paragraph("<b>Zero Lag & Fast Rendering:</b> Re-renders 6 real-time charts simultaneously without frame drops. Tailwind provides an authentic, clean dark SRE theme.", table_cell_style)],
        [Paragraph("<b>Recharts</b>", table_cell_style), Paragraph("Renders interactive real-time time-series telemetry charts.", table_cell_style), Paragraph("Provides synchronized time scrubbers, area gradients, and dynamic glowing red dots when anomaly thresholds are breached.", table_cell_style)],
        [Paragraph("<b>SQLite3<br/>(perfguard.db)</b>", table_cell_style), Paragraph("Embedded database storing telemetry history, service registries, and incident tickets.", table_cell_style), Paragraph("<b>Zero-Configuration:</b> Requires no standalone database service. Provides atomic ACID transactions with ultra-low latency.", table_cell_style)],
        [Paragraph("<b>Scikit-Learn<br/>(StandardScaler)</b>", table_cell_style), Paragraph("Normalizes the 7 telemetry metrics before feeding them into the PyTorch model.", table_cell_style), Paragraph("Metrics have wildly different units (CPU is 0-100%, Response Time is 0-2000ms). Z-score normalization puts all metrics on equal footing.", table_cell_style)],
    ]
    t_tech = Table(tech_data, colWidths=[85, 205, 225])
    t_tech.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_tech)

    # Page Break for Code & Calculations
    story.append(PageBreak())

    # Section 3: Calculation Happens in This Code
    story.append(Paragraph("3. Calculation Happens in This Code (Mathematical Formulation)", h1_style))
    story.append(Paragraph("All core calculations are located in <b>backend/ml/autoencoder.py</b> and <b>backend/ml/data_processor.py</b>. Walk your examiner through these 5 mathematical steps:", body_style))
    story.append(Spacer(1, 4))

    # Step 1
    story.append(Paragraph("Step 1: Metric Ingestion & Z-Score Normalization (data_processor.py)", h2_style))
    story.append(Paragraph("Incoming telemetry is represented as a 7-dimensional vector: <i>X = [cpu, memory, response_time, request_rate, error_rate, network_latency, disk_io]</i>. Each raw value is standardized using its training mean (&mu;) and standard deviation (&sigma;):", body_style))
    story.append(Spacer(1, 2))
    
    f1 = Table([[Paragraph("<b>z<sub>i</sub> = (x<sub>i</sub> - &mu;<sub>i</sub>) / &sigma;<sub>i</sub></b> &nbsp;&nbsp;&nbsp;&nbsp; <i>(Transforms all metrics to mean 0, variance 1)</i>", callout_style)]], colWidths=[515])
    f1.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")), ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")), ('PADDING', (0,0), (-1,-1), 6)]))
    story.append(f1)
    story.append(Spacer(1, 6))

    # Step 2
    story.append(Paragraph("Step 2: Autoencoder 3D Bottleneck Compression (autoencoder.py Lines 28-54)", h2_style))
    story.append(Paragraph("The PyTorch neural network compresses the 7 normalized metrics into a tight 3-dimensional latent space, then reconstructs them:", body_style))
    story.append(Spacer(1, 2))

    code_snippet = """class AutoencoderNet(nn.Module):
    def __init__(self, input_dim=7, latent_dim=3):
        super().__init__()
        # Encoder: 7 -> 16 -> 8 -> 3
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 16), nn.BatchNorm1d(16), nn.LeakyReLU(0.1),
            nn.Linear(16, 8), nn.BatchNorm1d(8), nn.LeakyReLU(0.1),
            nn.Linear(8, latent_dim)   # 3D Bottleneck
        )
        # Decoder: 3 -> 8 -> 16 -> 7
        self.decoder = nn.Sequential(
            nn.Linear(latent_dim, 8), nn.BatchNorm1d(8), nn.LeakyReLU(0.1),
            nn.Linear(8, 16), nn.BatchNorm1d(16), nn.LeakyReLU(0.1),
            nn.Linear(16, input_dim)  # Reconstructed Output
        )
    def forward(self, x):
        return self.decoder(self.encoder(x))"""
    
    t_code = Table([[Paragraph(code_snippet.replace('\n', '<br/>').replace(' ', '&nbsp;'), code_style)]], colWidths=[515])
    t_code.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#0f172a")),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    t_code.setStyle(TableStyle([
        ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor("#f8fafc"))
    ]))
    # Adjust code text color
    code_white = ParagraphStyle('CodeWhite', parent=code_style, textColor=colors.HexColor("#f8fafc"))
    t_code = Table([[Paragraph(code_snippet.replace('\n', '<br/>').replace(' ', '&nbsp;'), code_white)]], colWidths=[515])
    t_code.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#0f172a")),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_code)
    story.append(Spacer(1, 6))

    # Step 3
    story.append(Paragraph("Step 3: Reconstruction Error Calculation (autoencoder.py Lines 223-225)", h2_style))
    story.append(Paragraph("The system computes the squared discrepancy between the input and reconstructed output across all 7 metrics:", body_style))
    story.append(Spacer(1, 2))
    
    f2 = Table([[Paragraph("<b>MSE = (1 / 7) &sum;<sub>i=1..7</sub> (z<sub>i</sub> - &#382;<sub>i</sub>)<sup>2</sup></b> &nbsp;&nbsp;&nbsp;&nbsp; <i>(Reconstruction Loss)</i>", callout_style)]], colWidths=[515])
    f2.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")), ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")), ('PADDING', (0,0), (-1,-1), 6)]))
    story.append(f2)
    story.append(Spacer(1, 6))

    # Step 4
    story.append(Paragraph("Step 4: Dynamic Statistical Thresholding (autoencoder.py Line 228)", h2_style))
    story.append(Paragraph("During training on 1,536 clean telemetry samples, the model calculates the MSE for all samples and sets the threshold at the <b>95th percentile</b>:", body_style))
    story.append(Spacer(1, 2))
    f3 = Table([[Paragraph("<b>Threshold (&tau;) = Percentile<sub>95</sub>(MSE<sub>train</sub>) &asymp; 0.4419</b><br/>If <b>MSE &gt; &tau;</b> &#8658; <b>ANOMALY DETECTED!</b> &nbsp;|&nbsp; If <b>MSE &le; &tau;</b> &#8658; <b>NORMAL OPERATION</b>", callout_style)]], colWidths=[515])
    f3.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fef2f2")), ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#fecaca")), ('PADDING', (0,0), (-1,-1), 6)]))
    story.append(f3)
    story.append(Spacer(1, 6))

    # Step 5
    story.append(Paragraph("Step 5: Feature Attribution / Root-Cause Analysis (autoencoder.py Lines 258-264)", h2_style))
    story.append(Paragraph("Rather than flagging an unexplainable alert, PerfGuard calculates each metric's relative error contribution:", body_style))
    story.append(Spacer(1, 2))
    f4 = Table([[Paragraph("<b>Attribution<sub>i</sub> = [ (z<sub>i</sub> - &#382;<sub>i</sub>)<sup>2</sup> / Total Squared Error ] &times; 100%</b><br/><i>Example: If Memory has 82.4% attribution, the system isolates a <b>Memory Leak</b> rather than guessing.</i>", callout_style)]], colWidths=[515])
    f4.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f0fdf4")), ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#bbf7d0")), ('PADDING', (0,0), (-1,-1), 6)]))
    story.append(f4)

    # Page Break for Output & Screens
    story.append(PageBreak())

    # Section 4: Output Ela Osthundhi?
    story.append(Paragraph("4. Output Ela Osthundhi? (Dataflow & 8 UI Modules)", h1_style))
    story.append(Paragraph("Telemetry flows continuously from the background simulation to the PyTorch ML engine, updates SQLite, and delivers real-time output across 8 UI screens at <b>http://localhost:5173</b>:", body_style))
    story.append(Spacer(1, 4))

    screens_data = [
        [Paragraph("Dashboard Screen", table_header_style), Paragraph("What It Displays & What the Examiner Sees", table_header_style)],
        [Paragraph("<b>1. Overview</b>", table_cell_style), Paragraph("Fleet Health Score (0-100%), active alert cards, summary cards for all 5 services, and an authentic <b>Live Terminal Console</b> showing real-time background ML evaluation logs.", table_cell_style)],
        [Paragraph("<b>2. Applications</b>", table_cell_style), Paragraph("Tabular status of the 5 microservices (<i>Payment Gateway, Authentication Service, E-Commerce API, Database Service, User Management</i>) with health badges and 95th percentile latency.", table_cell_style)],
        [Paragraph("<b>3. Live Metrics</b>", table_cell_style), Paragraph("6 real-time synchronized graphs (CPU, RAM, Latency, RPS, Error Rate, Disk I/O). When an anomaly occurs, <b>bright red glowing dots</b> plot along the breached timeline.", table_cell_style)],
        [Paragraph("<b>4. Anomaly Detector</b>", table_cell_style), Paragraph("Real-time circular gauge comparing current MSE to the 0.4419 threshold, a feature attribution bar chart, and an interactive <b>'What-If' Metric Simulator Sandbox</b> with live sliders.", table_cell_style)],
        [Paragraph("<b>5. Incident Log</b>", table_cell_style), Paragraph("Automated incident management board with timestamps, affected service, severity, status workflow (<i>Open, Investigating, Resolved</i>), diagnostic root-cause playbooks, and an <b>Export CSV</b> button.", table_cell_style)],
        [Paragraph("<b>6. Dataset Management</b>", table_cell_style), Paragraph("Repository of telemetry datasets (including <code>sample_performance_metrics.csv</code> with 1,600 rows), min/max/mean/std statistical tables, and live CSV data preview.", table_cell_style)],
        [Paragraph("<b>7. Model Training</b>", table_cell_style), Paragraph("Visual neural network architecture diagram (7 &#8594; 16 &#8594; 8 &#8594; 3 &#8594; 8 &#8594; 16 &#8594; 7), real-time training loss curves, and epoch/batch-size controls with a <b>Retrain Model</b> button.", table_cell_style)],
        [Paragraph("<b>8. Settings</b>", table_cell_style), Paragraph("Telemetry cadence configuration (1s to 10s), anomaly sensitivity controls, and academic capstone project metadata.", table_cell_style)],
    ]
    t_screens = Table(screens_data, colWidths=[130, 385])
    t_screens.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_screens)
    story.append(Spacer(1, 10))

    # Section 5: Live Demo Script
    story.append(Paragraph("5. Step-by-Step Live Demo Script for Sir/Examiners", h1_style))
    demo_steps = [
        "<b>Step 1 - Show Baseline:</b> Open <code>http://localhost:5173</code>. Point out that the header indicates <i>'Monitoring Active'</i> and System Health is at 100%.",
        "<b>Step 2 - Demonstrate Live Telemetry:</b> Navigate to <b>Live Metrics</b>. Show how all 6 charts update in sync every 2 seconds with natural diurnal traffic patterns.",
        "<b>Step 3 - Inject Real Anomaly:</b> Click the <b>'Simulate Anomaly'</b> dropdown in the top header and select <b>'Memory Leak'</b>.",
        "<b>Step 4 - Observe Detection:</b> On <b>Live Metrics</b>, watch Memory Utilization climb past 90%, immediately marked with glowing red anomaly dots. Switch to <b>Anomaly Detector</b>: the reconstruction gauge swings into the red alert zone, and the attribution bar shows Memory contributing > 80% of the error.",
        "<b>Step 5 - Review SRE Incident:</b> Open <b>Incident Log</b>. Show the newly created incident ticket containing a realistic root-cause hypothesis and corrective action checklist. Click <b>'Export CSV'</b> to demonstrate data export."
    ]
    for step in demo_steps:
        story.append(Paragraph(f"&#8226;&nbsp; {step}", body_style))
        story.append(Spacer(1, 2))

    # Section 6: Top 5 Viva Questions
    story.append(Spacer(1, 8))
    story.append(Paragraph("6. Top 5 Viva Questions & Winning Defense Answers", h1_style))

    viva_qa = [
        ("Q1: Why did you use an Autoencoder instead of Random Forest or SVM?",
         "Answer: Supervised algorithms require labeled training data for every possible crash scenario. In production cloud microservices, new zero-day failure modes happen that were never seen before. Autoencoders are unsupervised: they learn what normal looks like, so any unexpected behavior produces high reconstruction error and gets flagged immediately."),
        
        ("Q2: What is the significance of the 3D latent bottleneck?",
         "Answer: Our raw input has 7 performance metrics. Squeezing them into 3 latent dimensions prevents the network from memorizing the data. Instead, it mathematically forces the model to learn the true physical correlations between metrics—such as the relationship between request surges, CPU load, and response time."),
        
        ("Q3: How do you identify which metric caused the anomaly?",
         "Answer: Through feature attribution in backend/ml/autoencoder.py. We calculate the individual squared error for each of the 7 metrics: (x_i - x_hat_i)^2 / Total Error. The metric with the highest error contribution is identified as the primary culprit."),
        
        ("Q4: Is the live telemetry hardcoded or dynamically generated?",
         "Answer: It is completely dynamic, sir. An asynchronous background daemon in backend/services/monitor_service.py generates metric observations every 2 seconds using sinusoidal diurnal curves and Gaussian noise. Each tick is inserted into SQLite, evaluated through the PyTorch model, and polled by React."),
        
        ("Q5: What makes this superior to traditional cloud threshold alerting?",
         "Answer: Static rules only inspect single metrics in isolation (e.g. CPU > 80%). They miss multivariate anomalies where multiple metrics are nominally moderate but in an impossible correlated state (e.g. 45% CPU with 0 RPS traffic). PerfGuard catches multivariate deviations and provides automated root-cause attribution.")
    ]

    for q, a in viva_qa:
        card_content = [
            [Paragraph(q, viva_q_style)],
            [Paragraph(f"<b>Defense:</b> {a}", viva_a_style)]
        ]
        t_card = Table(card_content, colWidths=[515])
        t_card.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#ffffff")),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
            ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ]))
        story.append(t_card)
        story.append(Spacer(1, 4))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[PerfGuard] PDF generated successfully: {filename}")

if __name__ == "__main__":
    out_pdf = sys.argv[1] if len(sys.argv) > 1 else "PerfGuard_Project_Report_and_Viva_Guide.pdf"
    build_pdf(out_pdf)
