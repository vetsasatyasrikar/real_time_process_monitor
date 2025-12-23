Real-Time Process Monitoring Dashboard — Publish Edition
=====================================================

A compact, readable dashboard for monitoring processes and system resources in real time.
This project is implemented with Python, Flask and psutil and is intended for engineers who
want a clear, accurate view of process CPU and memory usage without heavy dependencies.

Repository layout
- `app.py` — Flask application and API endpoints
- `requirements.txt` — Python dependencies (`flask`, `psutil`)
- `modules/data_collector.py` — OS interaction and safe per-process collection
- `modules/processor.py` — aggregation and system summaries
- `templates/index.html` — dashboard UI (Flask template)
- `static/style.css` — accessible dark theme (pure CSS)
- `static/script.js` — minimal client JS: polling, filtering, canvas charts

Why this project
- Accurate, student-friendly implementation of process monitoring concepts.
- Demonstrates safe OS interaction (psutil), resource accounting, and UI separation.
- Lightweight, easy to explain in documentation or a short demo.

Quick start (Windows PowerShell)
```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
# Open http://127.0.0.1:5000 in your browser
```

Quick start (Linux / macOS)
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
# Open http://127.0.0.1:5000 in your browser
```

Core design choices (concise)

- Per-process CPU normalization
  - `psutil` may report a process using multiple cores with values >100 when aggregated across cores.
  - To present a bounded and intuitive per-process metric, the collector divides the raw per-process
    CPU percent by the number of logical CPUs (single-core-equivalent percentage). The collector
    also clamps values at 100 to avoid confusion.

- Accurate system totals
  - The dashboard summary uses `psutil.cpu_percent(interval=0.1)` and `psutil.virtual_memory()`
    to report authoritative system-wide CPU and memory percentages (both 0–100%). This avoids
    summing per-process percents which can exceed 100.

- System Idle Process handling
  - Some platforms expose an `Idle` or `System Idle Process` (often PID 0). The collector detects
    common idle names and flags those entries as `is_idle`, then visually dims them and excludes
    them from certain aggregate counts so totals are not skewed.

- Safe polling and performance
  - Per-process CPU queries use non-blocking `cpu_percent(interval=None)` calls; system CPU uses
    a short (0.1s) snapshot only for the summary card. The client polling interval is configurable
    (2s/3s/5s/10s) and defaults to 3s to avoid heavy load on the system.

UI & UX decisions
- Modern dark theme with high contrast for readability.
- No external JS frameworks: charts are simple canvas drawings so the front-end is easy to inspect.
- No flashing or distracting animations — visual cues are conservative and evaluators-friendly.
- Table features: sticky header, search by name/PID, sorting by CPU/memory/PID/name, row highlights
  for high usage, and a process detail modal (terminate disabled by default).

Safety and deployment notes
- Termination endpoint is disabled by default: `app.config['ALLOW_TERMINATE'] = False` in `app.py`.
  Enable only in controlled environments and with user consent for demonstrations.

Limitations
- The first per-process CPU sample may be zero until a subsequent poll (a known `psutil` behavior).
- The per-process normalization provides a single-number approximation (single-core view). For
  deep multi-threaded profiling, use dedicated profilers or raw system tools.

Contributing & License
- This repository is intended for educational and demonstrative use. If you adapt the code,
  please keep clear comments and attribution.

Support
- For questions or demo requests, open an issue in the repository or contact the author.

Enjoy — a compact, accurate, and explainable process monitor suitable for demonstrations and teaching.
Real-Time Process Monitoring Dashboard
======================================

Student-friendly CA2 project: a simple real-time process monitor built with Python, psutil and Flask.

Project structure
- real_time_process_monitor/
  - app.py
  - requirements.txt
  - README.md
  - modules/
    - data_collector.py
    - processor.py
  - templates/
    - index.html
  - static/
    - style.css
    - script.js

Short descriptions
- Data Collection Module: interacts with OS via `psutil` to gather process info.
- Processing & Analysis Module: sorts, formats and aggregates process metrics.
- Frontend Dashboard Module: Flask app that serves the GUI and provides JSON APIs.

Requirements
- Python 3.8+ (student laptop)
- pip

Setup & run (Windows example)
1. Create and activate virtual environment

```powershell
python -m venv venv
venv\Scripts\Activate.ps1  # or venv\Scripts\activate
```

Real-Time Process Monitoring Dashboard
======================================

Student-friendly CA2 project: a simple real-time process monitor built with Python, psutil and Flask.

Project structure
- real_time_process_monitor/
  - app.py
  - requirements.txt
  - README.md
  - modules/
    - data_collector.py        # OS interaction and safe collection
    - processor.py             # Aggregation and summaries
  - templates/
    - index.html               # Flask HTML template (frontend)
  - static/
    - style.css                # Modern, dark-themed CSS (no flashy animations)
    - script.js                # Minimal JS: polling, filtering, canvas charts

Requirements
- Python 3.8+
- pip
- Install dependencies: `pip install -r requirements.txt`

Quick run (Windows PowerShell)
```powershell
python -m venv venv
venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
python app.py
# open http://127.0.0.1:5000
```

Key implementation notes (important for CA2)

- CPU calculation logic:
  - The collector reads per-process CPU using `psutil.Process.cpu_percent(interval=None)` which can exceed 100% on multi-core systems if a process uses multiple cores.
  - To present per-process CPU as a realistic single-core percentage (0–100%), we divide the raw process CPU percent by the number of logical CPUs: `cpu_norm = raw_cpu / logical_cpus` and clamp the result to 100%.
  - The dashboard's total CPU usage is taken from `psutil.cpu_percent(interval=0.1)` (system-wide 0–100%) rather than summing per-process values. This avoids totals >100% and gives accurate system usage.

- Handling System Idle Process:
  - Some OSes (Windows) expose a 'System Idle Process' (often PID 0). The collector detects common idle names and labels them (`is_idle=True`) and does not let them skew summaries.

- Memory calculation:
  - Total memory usage is read from `psutil.virtual_memory().percent` for an accurate system-level percentage.
  - Per-process memory is read using `Process.memory_percent()` and shown as a per-process percent of system memory.

- Safe refresh logic:
  - The `/api/processes` endpoint uses a short 100ms system CPU snapshot (`psutil.cpu_percent(interval=0.1)`) for an accurate total while per-process calls are non-blocking.
  - Client-side auto-refresh is configurable (2s/3s/5s/10s) and defaults to 3s. The server does not perform heavy polling.

Frontend UI decisions
- Dark, modern, minimal — good contrast and readable typography.
- No external JS frameworks or heavy libraries; charts are simple canvas line graphs drawn with plain JS.
- UI features: search by name/PID, sort by CPU/memory/PID/name, manual refresh, auto-refresh interval selector, and a process detail modal (terminate disabled by default).

Academic safety
- Code is intentionally simple, well-commented and modular so it's explainable during viva.
- Termination endpoint is disabled by default (`app.config['ALLOW_TERMINATE']=False`) to avoid accidental kills.

Viva-ready bullets
- Explain how `psutil` provides per-process and system metrics and why we normalize per-process values.
- Show separation: `data_collector` (OS access), `processor` (aggregation), `app.py` + templates (presentation).
- Describe how idle processes are identified and excluded from totals.
- Explain UI controls: search, sort, refresh interval and why client-side filtering improves responsiveness.
- Discuss limitations: first-call per-process CPU may be 0 until polled a second time; system CPU is sampled with small blocking interval for accuracy.

If you want, I can also:
- Add a small automated demo script that simulates load for testing terminate behavior.
- Prepare a one-page slide for your CA2 viva summarizing components and key code snippets.
