# TransitOps Backend (odoo-hackathon-2026-TeamEpic)

This repository contains the TransitOps backend API (Express + PostgreSQL).

Quick start

1. Install dependencies:

```bash
npm install
```

2. Configure environment (copy `.env.example` to `.env` and update values):

```bash
cp .env.example .env
# edit .env with DB credentials
```

3. Create database (if not already created):

```bash
psql -U <db_user> -c "CREATE DATABASE transitops;"
```

4. Start the server:

```bash
npm run dev
# or
npm start
```

5. Run quick scripted checks (server must be running):

```bash
node test_endpoints.js
```

Run automated tests (scaffolded):

```bash
npm install --save-dev jest supertest
npm test
```

API endpoints

- `POST /api/auth/signup` - create user
- `POST /api/auth/login` - login
- `GET /api/auth/me` - profile (auth)
- `GET/POST /api/vehicles` - list/create vehicles
- `POST /api/trips` - create trip
- `POST /api/trips/:id/dispatch` - dispatch
- `POST /api/trips/:id/complete` - complete
- `POST /api/trips/:id/cancel` - cancel
- `POST /api/maintenance` - create maintenance
- `PUT /api/maintenance/:id/close` - close maintenance
- `POST /api/fuel-logs` - create fuel log
- `POST /api/fuel-logs/expense` - create expense
- `GET /api/reports/export` - CSV export

If you'd like, I can expand the automated tests to cover more flows or add a Dockerfile.