# SplitLedger

A containerized 3-tier web application (Frontend, Backend, Database) built and orchestrated from scratch using Docker, Docker Compose, and Nginx.

## Architecture
- Frontend (nginx:80 -> host 3000): Serves static HTML/CSS/JS, proxies /api/ requests to the backend, adds security headers, and enforces session checks via internal auth_request /_auth.
- Backend (python:5000): Handles API logic, authentication, and database communication (kept private inside Docker networks).
- Database (postgres): Persistent PostgreSQL storage mounted to the db_data Docker volume, initialized with init.sql.

## Key Features
- Custom Dockerfiles written for all three tiers (frontend, backend, database).
- Docker Compose orchestration with health checks and depends_on service_healthy startup ordering.
- Network isolation using two separate bridge networks (frontend_net and backend_net).
- Security best practices: Database and backend ports are not exposed externally; .env is excluded via .gitignore.

## How to Run Locally
1. Clone: git clone https://github.com/Shaan027/SplitLedger.git
2. Enter folder: cd SplitLedger
3. Create a .env file with POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, SECRET_KEY, and COOKIE_SECURE.
4. Start containers: docker compose up -d --build
5. Open in browser: http://localhost:3000
