# SplitLedger

A 3-tier Dockerized expense splitter built from scratch using Docker, Docker Compose, and Nginx.

## What I Built
- Custom Dockerfiles for frontend, backend, and database.
- docker-compose.yml with health checks, service_healthy dependencies, and db_data volume.
- Two isolated bridge networks (frontend_net and backend_net).
- Nginx reverse proxy for /api/ (port 5000) and session auth guard (/_auth).

## How to Run Locally
1. Clone: git clone https://github.com/Shaan027/SplitLedger.git
2. Go to folder: cd SplitLedger
3. Create .env with POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, SECRET_KEY, COOKIE_SECURE.
4. Run: docker compose up -d --build
5. Open: http://localhost:3000
