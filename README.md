# Parkix — Smart Parking Management System (Indonesia)

A modern, responsive and fully interactive smart-parking administrator dashboard for an
Indonesian facility using the flexible **XX XXXX XX** license plate format — any two-letter
region code, **1–4 digits** and a two-letter suffix. The system models local laptop-based
ALPR processing with **YOLOv8n + EasyOCR**, infrared parking sensors and a centralized
MySQL database.

> **Prototype notice**
> The React app in this repository is an interactive frontend prototype. All recognition,
> IoT telemetry, camera feeds and database synchronization shown in the UI are clearly
> labelled **simulation** data. No YOLOv8n or EasyOCR inference runs in the browser.
> The optional Express/MySQL/Python services in this repository are provided as the
> production integration path and include a no-fake-output local AI service.

---

## One-command setup on a friend's computer (from GitHub)

Docker Desktop is the only runtime requirement. On Windows the script installs Docker
Desktop automatically with `winget` when it is missing; **you do not need to install
Node.js or MySQL manually**. If the first run asks for a Windows restart, restart and run
the same script again.

### Windows

```powershell
git clone https://github.com/v43727400-hue/parkix-web-apps.git
cd parkix-web-apps
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

The whole thing as a single command:

```powershell
git clone https://github.com/v43727400-hue/parkix-web-apps.git; cd parkix-web-apps; powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

### macOS / Linux

```bash
git clone https://github.com/v43727400-hue/parkix-web-apps.git && cd parkix-web-apps && bash scripts/start.sh
```

### What the script does

1. Verifies or installs Docker Desktop.
2. Builds the React dashboard, the Express API.
3. Starts MySQL 8.4 and **automatically creates the `parkix_db` database**.
4. Imports `database/schema.sql` (9 tables) and `database/seed.sql` (demo data).
5. Starts the API, waits for health checks and opens the application.

| Service | Local address | Notes |
| ------- | ------------- | ----- |
| Dashboard | `http://localhost:8080` | Login below |
| API health | `http://localhost:4000/api/health` | Express |
| MySQL | `127.0.0.1:3307` | DB `parkix_db`, user `parkix_app`, password `parkix_demo_password` |

Useful commands:

```bash
docker compose ps                 # container status
docker compose logs -f api        # API logs
docker compose down               # stop everything
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1 -ResetData   # reload DB seed
```

> **Database + UI note:** the dashboard ships with its clearly labelled simulation
> dataset so it is interactive without hardware. The Docker stack still starts and seeds
> MySQL and the Express API so the backend is ready for integration. The local API is
> documented below. For production use, change the demo passwords/secrets in
> `docker-compose.yml`.

### Without Docker (frontend-only demo)

If Docker cannot be installed, Node.js 20+ is enough to run the dashboard in simulation
mode:

```powershell
git clone https://github.com/v43727400-hue/parkix-web-apps.git
cd parkix-web-apps
npm install
npm run dev
```

The development URL is `http://localhost:5173`. This path does not start MySQL.

---

## Demo access

| Field    | Docker setup | Local development |
| -------- | ------------ | ----------------- |
| URL      | `http://localhost:8080` | `http://localhost:5173/login` |
| Email    | `admin@parkix.id` | `admin@parkix.id` |
| Password | `admin123` | `admin123` |

Demo data is stored in `localStorage`. You can restore it from
**Settings → Demo data → Reset demo dataset**.

---

## Included functionality

| Module | What works |
| ------ | ---------- |
| **Login** | Email/password authentication, show/hide password, remember me, forgot-password demo, protected routes, hashed demo password |
| **Dashboard** | 6 live statistic cards, occupancy donut, vehicle-activity charts (today / 7 days / 30 days), recent movements, ALPR live card, laptop service health, interactive slot map |
| **Parking slots** | 24 bays across zones A/B/C, status colours, search, zone/status/sensor filters, sensor sync, slot detail modal, maintenance mode, reservation and exit shortcuts |
| **ALPR console** | **Real browser webcam/USB camera access**, simulated camera capture, YOLOv8n/EasyOCR pipeline view, confidence gauge, original + cropped plate, validation result, history table, manual correction, verify/reject, clear simulation labelling |
| **Vehicle entry** | Device camera or simulated entrance feed, 10-step laptop pipeline, registered/unregistered vehicle handling, active-session conflict detection, auto slot assignment, confidence policy, ledger entry, gate receipt |
| **Vehicle exit** | Device camera or simulated exit feed, active-session matching, live duration, fee calculation, unmatched-exit warning, manual verification, sensor-gated slot release |
| **Vehicles** | Search, type/status filters, add/edit/delete, plate validation, vehicle profile and parking history |
| **Transactions** | Search, status tabs, date range, pagination, detail modal, receipt printing, CSV export, fee/timeline breakdown |
| **Reservations** | Full CRUD-like status management, automatic slot holds, pending/confirmed/completed/cancelled/expired, Android integration preview |
| **Reports** | Date range and daily/weekly/monthly aggregation, activity, peak hours, live occupancy, top vehicles, duration trend, monthly totals, summary table, CSV export, print layout |
| **System monitoring** | Laptop host telemetry, live CPU/RAM chart, camera selector and preview, AI engine status, IR sensor table, MySQL status and simulated sync, event log, architecture map |
| **Settings** | Profile, facility preferences, ALPR threshold and engines, notification rules, password change, RBAC matrix, integration endpoints, demo data reset/export |

All navigation, filters, search fields, modals, form validation, CSV exports and data
mutations are functional. Changes made through entry/exit flows immediately propagate to
slots, transactions and the dashboard.

---

## Architecture

```
USB / IP cameras          IR parking sensors
        │                         │
        └────────────┬────────────┘
                     ▼
        LAPTOP / PC — local processing unit
        ┌──────────────────────────────────────────┐
        │  YOLOv8n plate detector (Python)         │
        │  EasyOCR Indonesian recognition          │
        │  XX XXXX XX validation                   │
        │  Node.js + Express API (:4000)           │
        │  Python AI service (:8000)               │
        │  MySQL 8.0 (:3306)                       │
        └──────────────────┬───────────────────────┘
                           ▼
              React admin dashboard (Vite)
```

**The laptop is the central processing unit and local server.** No Raspberry Pi, edge SBC
or cloud inference is used anywhere in the design, workflow or configuration.

### Browser device camera access (webcam / USB)

The ALPR Console, Vehicle Entry and Vehicle Exit pages include a camera-source switch:

- **Simulated feed** — the original stylised SVG camera preview, no permission required.
- **Device camera** — requests real browser access via
  `navigator.mediaDevices.getUserMedia({ video: true })`.

When **Device camera** is selected, click **Request camera access** and allow the browser
prompt. The user can then:

- capture a still frame from the live webcam or USB camera;
- switch between multiple video inputs detected by the browser;
- stop the camera at any time; leaving the page also stops the media tracks;
- review the captured still in the recognition result panel.

**Camera requirements and privacy**

- Works on `http://localhost` (development and Docker URLs) or any HTTPS deployment.
  Browsers block camera APIs on plain HTTP LAN addresses.
- The camera prompt is triggered only by an explicit button click.
- Captured frames stay in browser memory and are **not uploaded or persisted** by the
  dashboard. Recognition output is still simulated; the frame is not sent to the Python
  ALPR service automatically.
- If access is denied, no camera is found, or the device is busy, the panel shows a clear
  error and the simulated feed remains available.
- Browser permission can be revoked from the site settings at any time.

### Why a fine-tuned YOLOv8n is required

A stock `yolov8n.pt` COCO model detects vehicles, not license plates. The Python
service expects a YOLOv8n checkpoint fine-tuned on an Indonesian plate dataset at
`ai-service/models/plate_yolov8n.pt`. Training instructions are in
[`ai-service/README.md`](ai-service/README.md). The service returns HTTP 503 rather than
fabricating a result when weights are missing.

---

## Technology stack

- **Frontend:** React 18, JavaScript ES2022, Vite, Tailwind CSS, React Router DOM, Recharts, Lucide React
- **Backend:** Node.js 20+, Express 4, mysql2, bcryptjs, JWT, Helmet, rate limiting
- **AI service:** Python 3.10+, FastAPI, ultralytics YOLOv8n, EasyOCR, OpenCV
- **Database:** MySQL 8.0+
- **Prototype data:** seeded Indonesian vehicles, 24 slots, six months of transaction history, reservations, ALPR logs

---

## Project structure

```
parkix-web-app/
├─ src/
│  ├─ components/          Reusable cards, tables, modal, plate display, camera feed, badges
│  ├─ context/             App state, auth, persistence and business actions
│  ├─ data/mockData.js     Clearly labelled seeded demo data + simulation presets
│  ├─ layouts/             Responsive dashboard shell
│  ├─ pages/               All 12 application pages
│  ├─ services/api.js      API adapter (mock by default, Express endpoints documented)
│  ├─ utils/               Indonesian plate validation, formatters, CSV
│  ├─ App.jsx
│  └─ main.jsx
├─ server/                 Local Express API (production integration scaffold)
│  ├─ src/routes/          auth, vehicles, slots, transactions, reservations, ALPR, reports…
│  ├─ .env.example
│  └─ package.json
├─ ai-service/             Local FastAPI YOLOv8n + EasyOCR service
│  ├─ app.py
│  ├─ alpr_engine.py
│  ├─ requirements.txt
│  └─ README.md
├─ database/
│  ├─ schema.sql           9 required tables + reporting views
│  └─ seed.sql             Demo administrator, cameras, sensors, bays, vehicles, sessions
├─ scripts/
│  ├─ start.ps1            One-command Windows setup (Docker auto-install + DB seed)
│  └─ start.sh             One-command macOS/Linux setup
├─ docker/nginx.conf       SPA fallback + /api reverse proxy
├─ docker-compose.yml      MySQL + Express API + Nginx-served frontend
├─ Dockerfile              Multi-stage React production build
├─ .env.example
├─ tailwind.config.js
└─ package.json
```

---

## Run the frontend

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the demo credentials above.

Production build:

```bash
npm run build
npm run preview
```

Optional frontend environment file (`.env`):

```env
VITE_USE_MOCK=true
VITE_API_BASE_URL=http://localhost:4000/api
```

> The shipped UI reads from `AppContext` and the seeded mock data so it is fully
> interactive without hardware. `src/services/api.js` defines the mock/real adapter
> boundary and the expected Express endpoints. Wiring every page action to the live API
> is the next integration step; the backend contract is already in place.

---

## Manual backend setup (without Docker)

### 1. MySQL schema and demo data

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Create a restricted application user:

```sql
CREATE USER 'parkix_app'@'localhost' IDENTIFIED BY 'replace-this-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON parkix_db.* TO 'parkix_app'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Express API

```bash
cd server
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev
```

The API listens on `http://localhost:4000`; health check: `GET /api/health`.

Set `ALPR_MODE=simulation` while no camera/model is available, or `ALPR_MODE=real` once
the Python service and YOLOv8n weights are ready.

### 3. Local Python ALPR service (real mode)

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env
uvicorn app:app --host 127.0.0.1 --port 8000
```

See [`ai-service/README.md`](ai-service/README.md) for fine-tuning YOLOv8n on Indonesian
plates and configuring EasyOCR.

### API overview

| Method | Endpoint | Auth | Purpose |
| ------ | -------- | ---- | ------- |
| POST | `/api/auth/login` | Public | bcrypt login, HttpOnly JWT cookie |
| GET | `/api/auth/me` | JWT | Current administrator |
| POST | `/api/auth/logout` | JWT | Clear session |
| GET/POST | `/api/vehicles` | JWT / operator | Registry CRUD |
| GET | `/api/parking-slots` | JWT | Live slots + sensors |
| PATCH | `/api/parking-slots/:id/status` | operator | Maintenance / hold management |
| GET | `/api/transactions` | JWT | Filtered parking ledger |
| POST | `/api/transactions/entry` | operator | Create verified entry |
| POST | `/api/transactions/:id/exit` | operator | Sensor-gated exit + slot release |
| GET/POST | `/api/reservations` | JWT / operator | Reservation management |
| PATCH | `/api/reservations/:id` | operator | Confirm/cancel/complete/expire |
| GET | `/api/alpr/logs` | JWT | Recognition history |
| POST | `/api/alpr/capture` | JWT | Forward frame to local YOLOv8n/EasyOCR |
| PATCH | `/api/alpr/logs/:id/verify` | operator | Verify/reject log only (never auto-creates a transaction) |
| GET | `/api/monitoring/status` | JWT | Laptop, cameras, AI, sensors, MySQL |
| GET | `/api/reports/summary?from&to` | JWT | Aggregated analytics |
| GET | `/api/dashboard/summary` | JWT | Dashboard counters |

---

## Security implementation

- JWT stored in an **HttpOnly, SameSite cookie** (`secure` in production).
- Passwords hashed with **bcrypt** on the backend (server seed uses cost 12).
- Role-based access (`super_admin`, `operator`, `viewer`) enforced on API mutation routes.
- Helmet security headers, CORS allow-list, request limits and login rate limiting.
- Parameterized SQL queries only; no client-side database credentials or API secrets.
- **No database password, JWT secret or camera password is ever bundled into React.**
- Redacted integration configuration in Settings; secrets belong in server-side `.env`.
- Demo-only frontend login uses a SHA-256 browser hash for convenience; production auth is
  delegated to the backend.
- Plate validation is enforced in both frontend and backend:
  `^[A-Z]{2}\s?\d{1,4}\s?[A-Z]{2}$` (any two-letter region, 1–4 digits; spaces optional on
  input, canonical output `BK 7 QM` / `BE 9184 TP`).
- Invalid-format ALPR results are never auto-verified and never create a transaction.
- Browser camera frames stay in local memory; this prototype does not upload or persist
  them. Camera permission is requested only from an explicit administrator action.
- IP cameras should be isolated on a local VLAN and the Python AI service must bind to
  `127.0.0.1`; never expose port 8000 or MySQL 3306 publicly.

---

## Database (9 required tables)

1. `users` — administrators, bcrypt hashes, RBAC role  
2. `vehicles` — Indonesian plate registry (any two-letter region)  
3. `parking_slots` — 24 bays with occupancy status and sensor association  
4. `parking_transactions` — entry/exit ledger, duration, fee, payment  
5. `parking_reservations` — pending/confirmed/completed/cancelled/expired holds  
6. `alpr_recognition_logs` — YOLO/OCR timing, confidence, validation, manual verification audit  
7. `camera_devices` — USB/IP camera connection state  
8. `iot_sensors` — IR sensor heartbeat and occupancy detection  
9. `system_logs` — audit trail for operators and services  

Indexes cover plates, statuses, timestamps, cameras and slots. See `database/schema.sql`.

| Recognition rule | Value |
| ---------------- | ----- |
| Primary format | `XX XXXX XX` |
| Region | Any two-letter Indonesian registration code (`BK`, `AA`, `AD`, `BE`, `BP`, …) |
| Middle number | **1 to 4 digits** (`7`, `52`, `836`, `9184`) |
| Suffix | Exactly two letters |
| Examples | `BK 7 QM`, `AA 52 KR`, `AD 836 LN`, `BE 9184 TP` |
| Regex | `^[A-Z]{2}\s?\d{1,4}\s?[A-Z]{2}$` |
| Display | Uppercase, normalized with spaces |

---

## Simulation presets

The ALPR, entry and exit pages include preset selectors so you can test edge cases:

- Registered valid vehicle with a 1-digit number (`BK 7 QM`)
- Valid but unregistered vehicle with a 2-digit number (`BL 42 QX`)
- Already parked / duplicate entry
- Low-confidence recognition
- Invalid character mix (`BK 12A4 XZ`)
- Invalid region prefix (`B 9921 ZZ` — a single-letter region does not match the XX rule)
- Unmatched exit and screen-confirmed slot release

Every simulated recognition is tagged **Simulation / Mock engine** and no result is
presented as real YOLOv8n/EasyOCR output.

---

## Manual QA checklist

- [x] Login with demo credentials, remember me and sign out  
- [x] Protected routes redirect unauthenticated users  
- [x] Dashboard cards and charts reflect entry/exit changes  
- [x] Slot filters, modal detail and maintenance changes  
- [x] Camera source switch requests browser permission and handles denied/busy/missing camera states  
- [x] Device camera capture uses the captured still in the recognition result panel  
- [x] Camera tracks stop when leaving the page or stopping the preview  
- [x] ALPR invalid result blocks verification until corrected  
- [x] Entry assigns a slot and marks it occupied  
- [x] Unmatched exit requires manual verification and reason  
- [x] Exit releases the bay after the simulated IR confirmation  
- [x] Reservation confirmation reserves a bay  
- [x] Vehicles CRUD validates the flexible Indonesian format (1–4 digit numbers) and prevents deleting an active vehicle  
- [x] Transaction search/date/status filters, modal and CSV export  
- [x] Reports daily/weekly/monthly views, print and CSV export  
- [x] Settings persist and ALPR threshold affects simulations  
- [x] Reset demo dataset restores seeded data  
- [x] Responsive layouts tested at tablet and desktop widths  
- [x] No Raspberry Pi referenced in code, configuration or architecture  

---

## Prototype limitations

- Camera feeds are stylized SVG previews, not real video streams.
- Sensor heartbeats, CPU/RAM values and database sync in the dashboard are simulated.
- Frontend actions persist to `localStorage`; they do not call MySQL.
- The Express API and Python service are integration-ready scaffolds. To go live:
  1. Connect the frontend data layer to the Express endpoints.
  2. Attach USB/IP cameras and stream frames to `POST /api/alpr/capture`.
  3. Connect IR sensors to update `iot_sensors` and call exits with `sensorConfirmed=true`.
  4. Train/install a YOLOv8n plate model and configure `ALPR_MODE=real`.
  5. Harden secrets, enable TLS, audit roles and perform a penetration test.

---

## License / usage

Built as a prototype for an Indonesian smart parking management system. The primary format
is `XX XXXX XX` with any two-letter region and 1–4 digits, for example `BK 7 QM`,
`AA 52 KR`, `AD 836 LN`, `BE 9184 TP` and `BP 1234 AB`. Foreign plate formats are still
rejected.
