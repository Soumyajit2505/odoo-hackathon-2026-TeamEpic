# TransitOps — Project Brain

Single reference file for the whole build. Keep this open while coding — it holds
the stack, folder structure, schema, business rules, and API map so nothing gets
built twice or forgotten.

---

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Backend | Node.js + Express.js | minimal setup, plain JS, huge docs/community |
| Database | PostgreSQL | relational fit for statuses + foreign keys |
| DB access | `pg` (node-postgres) | raw SQL — easier to reason about than an ORM when learning |
| Auth | `bcrypt` + `jsonwebtoken` | industry-standard, small API surface |
| Validation | `express-validator` | middleware-based, keeps controllers clean |
| Frontend | Plain HTML/CSS/JS (or EJS) | no build tools, no bundler, fastest to ship in 8 hrs |
| CSV export | `json2csv` (or hand-rolled) | mandatory deliverable, keep it simple |

No TypeScript, no React, no ORM, no Docker — none of it is required by the brief,
and each one costs setup time you don't have in an 8-hour window.

---

## 2. Final Folder Structure

```
transitops/
├── README.md                  # setup steps, stack, how to run
├── .env.example                # template for required env vars
├── .env                        # actual secrets (gitignored)
├── .gitignore
├── package.json
├── server.js                   # entry point — creates Express app, mounts routes

├── config/
│   └── db.js                    # PostgreSQL pool connection

├── constants/
│   └── status.js                 # single source of truth for all status enums

├── db/
│   ├── schema.sql                # CREATE TABLE statements — run once to init DB
│   └── seed.sql                  # sample data for demoing (optional but recommended)

├── middleware/
│   ├── auth.js                   # verifies JWT, attaches req.user
│   ├── roleCheck.js               # RBAC guard (Fleet Manager / Driver / Safety Officer / Financial Analyst)
│   └── errorHandler.js            # centralized error responses — every route funnels here

├── routes/
│   ├── auth.routes.js
│   ├── vehicle.routes.js
│   ├── driver.routes.js
│   ├── trip.routes.js
│   ├── maintenance.routes.js
│   ├── fuel.routes.js
│   ├── dashboard.routes.js
│   └── report.routes.js

├── controllers/
│   ├── auth.controller.js
│   ├── vehicle.controller.js
│   ├── driver.controller.js
│   ├── trip.controller.js         # dispatch/complete/cancel rules live here
│   ├── maintenance.controller.js  # open/close maintenance side-effects live here
│   ├── fuel.controller.js
│   ├── dashboard.controller.js
│   └── report.controller.js

├── models/
│   ├── vehicle.model.js
│   ├── driver.model.js
│   ├── trip.model.js
│   ├── maintenance.model.js
│   └── fuel.model.js

├── utils/
│   ├── validators.js              # cargo weight check, license expiry check, etc.
│   └── csvExport.js                # shared CSV-building helper for report.controller.js

└── public/
    ├── index.html
    ├── login.html
    ├── dashboard.html
    ├── vehicles.html
    ├── drivers.html
    ├── trips.html
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js                 # fetch() wrapper, attaches JWT to headers
        ├── dashboard.js
        ├── vehicles.js
        ├── drivers.js
        └── trips.js
```

**No unnecessary files.** Nothing here is decorative — every file maps to a
requirement in the brief. If a file isn't earning its place by hour 6, delete it.

---

## 3. Database Schema (`db/schema.sql`)

```sql
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role_id INT REFERENCES roles(id)
);

CREATE TABLE vehicles (
  id SERIAL PRIMARY KEY,
  registration_number VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100),
  type VARCHAR(50),
  max_load_capacity NUMERIC,
  odometer NUMERIC DEFAULT 0,
  acquisition_cost NUMERIC,
  status VARCHAR(20) DEFAULT 'Available' -- Available/On Trip/In Shop/Retired
);

CREATE TABLE drivers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  license_number VARCHAR(50) UNIQUE,
  license_category VARCHAR(50),
  license_expiry DATE,
  contact_number VARCHAR(20),
  safety_score NUMERIC DEFAULT 100,
  status VARCHAR(20) DEFAULT 'Available' -- Available/On Trip/Off Duty/Suspended
);

CREATE TABLE trips (
  id SERIAL PRIMARY KEY,
  source VARCHAR(100),
  destination VARCHAR(100),
  vehicle_id INT REFERENCES vehicles(id),
  driver_id INT REFERENCES drivers(id),
  cargo_weight NUMERIC,
  planned_distance NUMERIC,
  actual_distance NUMERIC,
  fuel_consumed NUMERIC,
  status VARCHAR(20) DEFAULT 'Draft', -- Draft/Dispatched/Completed/Cancelled
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE maintenance_logs (
  id SERIAL PRIMARY KEY,
  vehicle_id INT REFERENCES vehicles(id),
  description VARCHAR(200),
  cost NUMERIC,
  status VARCHAR(20) DEFAULT 'Active', -- Active/Closed
  created_at TIMESTAMP DEFAULT NOW(),
  closed_at TIMESTAMP
);

CREATE TABLE fuel_logs (
  id SERIAL PRIMARY KEY,
  vehicle_id INT REFERENCES vehicles(id),
  liters NUMERIC,
  cost NUMERIC,
  log_date DATE
);

CREATE TABLE expenses (
  id SERIAL PRIMARY KEY,
  vehicle_id INT REFERENCES vehicles(id),
  type VARCHAR(50), -- toll, misc, etc. (maintenance cost tracked in maintenance_logs)
  amount NUMERIC,
  expense_date DATE
);
```

---

## 4. Status Constants (`constants/status.js`)

Centralize every enum here so no controller ever hardcodes a status string.

```js
module.exports = {
  VEHICLE: {
    AVAILABLE: 'Available',
    ON_TRIP: 'On Trip',
    IN_SHOP: 'In Shop',
    RETIRED: 'Retired'
  },
  DRIVER: {
    AVAILABLE: 'Available',
    ON_TRIP: 'On Trip',
    OFF_DUTY: 'Off Duty',
    SUSPENDED: 'Suspended'
  },
  TRIP: {
    DRAFT: 'Draft',
    DISPATCHED: 'Dispatched',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled'
  },
  MAINTENANCE: {
    ACTIVE: 'Active',
    CLOSED: 'Closed'
  }
};
```

---

## 5. Business Rules Checklist (all mandatory — from PDF section 4)

Where each rule is enforced: **`trip.controller.js`** unless noted.

- [ ] Vehicle registration number unique → DB constraint (`UNIQUE`) + friendly error message
- [ ] Retired/In Shop vehicles excluded from dispatch dropdown → filter in `vehicle.model.js` query (`WHERE status = 'Available'`)
- [ ] Expired-license or Suspended drivers can't be assigned → check in `trip.controller.js` before dispatch
- [ ] Driver/vehicle already On Trip can't be reassigned → same check
- [ ] Cargo weight ≤ vehicle max load capacity → validated in `utils/validators.js`
- [ ] Dispatch → vehicle + driver → `On Trip`
- [ ] Complete → vehicle + driver → `Available`
- [ ] Cancel dispatched trip → vehicle + driver → `Available`
- [ ] Create active maintenance log → vehicle → `In Shop` (`maintenance.controller.js`)
- [ ] Close maintenance → vehicle → `Available` unless already `Retired`

---

## 6. API Route Map

| Method | Route | Controller | Notes |
|---|---|---|---|
| POST | `/api/auth/signup` | auth.controller | hash password before insert |
| POST | `/api/auth/login` | auth.controller | returns JWT |
| GET | `/api/vehicles` | vehicle.controller | filter by type/status/region |
| POST | `/api/vehicles` | vehicle.controller | Fleet Manager only |
| PUT | `/api/vehicles/:id` | vehicle.controller | |
| GET | `/api/drivers` | driver.controller | |
| POST | `/api/drivers` | driver.controller | Fleet Manager / Safety Officer |
| PUT | `/api/drivers/:id` | driver.controller | |
| POST | `/api/trips` | trip.controller | create as Draft |
| POST | `/api/trips/:id/dispatch` | trip.controller | runs all validation rules |
| POST | `/api/trips/:id/complete` | trip.controller | requires odometer + fuel input |
| POST | `/api/trips/:id/cancel` | trip.controller | |
| POST | `/api/maintenance` | maintenance.controller | sets vehicle → In Shop |
| PUT | `/api/maintenance/:id/close` | maintenance.controller | sets vehicle → Available |
| POST | `/api/fuel-logs` | fuel.controller | |
| POST | `/api/expenses` | fuel.controller | |
| GET | `/api/dashboard/kpis` | dashboard.controller | Active/Available Vehicles, Fleet Utilization %, etc. |
| GET | `/api/reports/fuel-efficiency` | report.controller | Distance / Fuel |
| GET | `/api/reports/operational-cost` | report.controller | Fuel + Maintenance per vehicle |
| GET | `/api/reports/roi` | report.controller | (Revenue − (Maint + Fuel)) / Acquisition Cost |
| GET | `/api/reports/export?type=csv` | report.controller | uses `utils/csvExport.js` |

---

## 7. KPI / Formula Reference (avoid recalculating logic differently in two places)

- **Fleet Utilization %** = (Vehicles On Trip / Total Active Vehicles) × 100
- **Fuel Efficiency** = Total Distance / Total Fuel (liters)
- **Operational Cost (per vehicle)** = SUM(fuel_logs.cost) + SUM(maintenance_logs.cost)
- **Vehicle ROI** = (Revenue − (Maintenance Cost + Fuel Cost)) / Acquisition Cost

---

## 8. Roles → Permissions

| Role | Can do |
|---|---|
| Fleet Manager | full CRUD on vehicles, maintenance, view all reports |
| Driver | create/view trips, view assigned vehicle/driver status |
| Safety Officer | manage drivers, view license/safety reports |
| Financial Analyst | view fuel/expense/cost/ROI reports only (read-only elsewhere) |

Enforced via `middleware/roleCheck.js` on each protected route.

---

## 9. Build Order (suggested, for the 8-hour window)

1. `db/schema.sql` + `config/db.js` — get Postgres talking to Express (30 min)
2. Auth (signup/login/JWT) + `middleware/auth.js` (45 min)
3. Vehicle + Driver CRUD (1 hr)
4. Trip lifecycle + all business rules (2 hrs — this is the core logic, budget the most time here)
5. Maintenance workflow (45 min)
6. Fuel/Expense logging (30 min)
7. Dashboard KPIs (45 min)
8. Reports + CSV export (1 hr)
9. Frontend wiring + polish (remaining time)

---

## 10. What NOT to build (bonus features — skip unless core is done early)

PDF export, email reminders, document management, dark mode, charts beyond
basic numbers. These are explicitly optional in the brief — don't spend time
here until sections 1–9 above are fully working and demoable.
