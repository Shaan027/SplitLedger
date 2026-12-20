# SplitLedger

A containerized **3-tier web application** (**Frontend**, **Backend**, **Database**) built and orchestrated from scratch using **Docker**, **Docker Compose**, and **Nginx**.

## Highlights & Engineering Decisions
- **Authored from Scratch:** Custom **Dockerfiles** for all three tiers (`frontend/`, `backend/`, `database/`)—no boilerplate templates copied blindly.
- **Orchestration & Health Gates:** `docker-compose.yml` manages service startup using health checks and `depends_on` (`service_healthy`), restart policies, and a named `db_data` volume for persistent PostgreSQL storage.
- **Network Segmentation:** Traffic is isolated across two Docker bridge networks (`frontend_net` for Nginx ↔ Backend, and `backend_net` for Backend ↔ PostgreSQL) so the database is never exposed to the frontend or public internet.
- **Reverse Proxy & Session Guard:** `nginx.conf` serves static assets, proxies `/api/` to the backend, applies security headers, and enforces session validation via `auth_request /_auth`.
- **Secrets Hygiene:** `.env` is excluded via `.gitignore` so credentials and `SECRET_KEY` are never committed.

## Architecture

```text
Browser (localhost:3000)
   │
   ▼
[ Frontend: Nginx (:80) ]  <── frontend_net ──>  [ Backend: Python (:5000) ]
                                                        │
                                                   backend_net
                                                        │
                                                        ▼
                                              [ Database: PostgreSQL ]
                                                 (volume: db_data)
```

## Project Structure

```text
SplitLedger/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── config.py
│   │   ├── data.py
│   │   ├── db.py
│   │   └── validators.py
│   ├── Dockerfile
│   ├── requirements.txt
│   └── wsgi.py
├── database/
│   ├── Dockerfile
│   └── init.sql
├── frontend/
│   ├── css/
│   │   ├── app.css
│   │   └── login.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── boot.js
│   │   ├── flat.js
│   │   └── login.js
│   ├── app.html
│   ├── login.html
│   ├── Dockerfile
│   └── nginx.conf
├── .gitignore
├── README.md
└── docker-compose.yml
```

## Getting Started (Local)

### Prerequisites
- Docker Engine and Docker Compose v2

### 1. Clone & Enter Directory
```bash
git clone [https://github.com/Shaan027/SplitLedger.git](https://github.com/Shaan027/SplitLedger.git)
cd SplitLedger
```

### 2. Configure Environment Variables
Create a `.env` file in the project root:
```env
POSTGRES_DB=splitledger
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password
SECRET_KEY=your_secret_key
COOKIE_SECURE=false
```

### 3. Build & Start
```bash
docker compose up -d --build
```

### 4. Verify Health & Open
```bash
docker compose ps
```
Confirm all services report healthy/running, then open `http://localhost:3000`.

## Operations
```bash
# Stream logs
docker compose logs -f

# Stop containers (preserve db_data volume)
docker compose down

# Stop containers and wipe database volume
docker compose down -v
```
