from pathlib import Path

root = Path(r"c:\Users\DC\OneDrive\Desktop\transitops")
files = {
    "server.js": '''const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const vehicleRoutes = require("./routes/vehicle.routes");
const driverRoutes = require("./routes/driver.routes");
const tripRoutes = require("./routes/trip.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
const fuelRoutes = require("./routes/fuel.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const reportRoutes = require("./routes/report.routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/fuel-logs", fuelRoutes);
app.use("/api/expenses", fuelRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "TransitOps API is Running" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}

module.exports = app;
''',
    "config/db.js": '''const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "transitops",
  password: process.env.DB_PASSWORD || "postgres",
  port: Number(process.env.DB_PORT || 5432)
});

const connect = async () => {
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ PostgreSQL Connected");
    return true;
  } catch (error) {
    console.error("❌ Database Connection Failed");
    console.error(error.message);
    return false;
  }
};

const initializeDatabase = async () => {
  try {
    const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
    const seedPath = path.join(__dirname, "..", "db", "seed.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    const seedSql = fs.readFileSync(seedPath, "utf8");

    await pool.query(schemaSql);
    await pool.query(seedSql);
    console.log("✅ Database schema initialized");
  } catch (error) {
    console.error("⚠ Database initialization skipped or failed");
    console.error(error.message);
  }
};

if (process.env.NODE_ENV !== "test") {
  connect().then((isConnected) => {
    if (isConnected && process.env.SKIP_DB_INIT !== "true") {
      initializeDatabase();
    }
  });
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  connect,
  initializeDatabase
};
''',
    "constants/status.js": '''module.exports = {
  VEHICLE: {
    AVAILABLE: "Available",
    ON_TRIP: "On Trip",
    IN_SHOP: "In Shop",
    RETIRED: "Retired"
  },
  DRIVER: {
    AVAILABLE: "Available",
    ON_TRIP: "On Trip",
    OFF_DUTY: "Off Duty",
    SUSPENDED: "Suspended"
  },
  TRIP: {
    DRAFT: "Draft",
    DISPATCHED: "Dispatched",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled"
  },
  MAINTENANCE: {
    ACTIVE: "Active",
    CLOSED: "Closed"
  }
};
''',
    "middleware/auth.js": '''const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "transitops-secret-key");
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid Token" });
  }
};
''',
    "middleware/roleCheck.js": '''module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const roleName = String(req.user.role || "").toLowerCase();
  const allowed = allowedRoles.map((role) => String(role).toLowerCase());

  if (allowed.includes(roleName) || allowed.includes("admin")) {
    return next();
  }

  return res.status(403).json({ success: false, message: "Forbidden" });
};
''',
    "middleware/errorHandler.js": '''module.exports = (err, req, res, next) => {
  console.error(err);
  res.status(err.statusCode || 500).json({ success: false, message: err.message || "Internal Server Error" });
};
''',
    "utils/validators.js": '''const validateCargoWeight = (cargoWeight, maxLoadCapacity) => Number(cargoWeight) <= Number(maxLoadCapacity);

const validateLicense = (licenseExpiry) => {
  if (!licenseExpiry) return false;
  return new Date(licenseExpiry) > new Date();
};

module.exports = { validateCargoWeight, validateLicense };
''',
    "utils/csvExport.js": '''const { Parser } = require("json2csv");

const buildCsv = (rows, fields) => {
  const parser = new Parser({ fields });
  return parser.parse(rows);
};

module.exports = { buildCsv };
''',
    "models/user.model.js": '''const db = require("../config/db");

const findByEmail = async (email) => {
  const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  return rows[0];
};

const findById = async (id) => {
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, r.name AS role
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.id = $1`,
    [id]
  );
  return rows[0];
};

const createUser = async (name, email, password, roleId = 2) => {
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, role_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role_id`,
    [name, email, password, roleId]
  );
  return rows[0];
};

module.exports = { findByEmail, findById, createUser };
''',
    "models/vehicle.model.js": '''const db = require("../config/db");

const getAvailableVehicles = async () => {
  const { rows } = await db.query("SELECT * FROM vehicles WHERE status = 'Available' ORDER BY id ASC");
  return rows;
};

module.exports = { getAvailableVehicles };
''',
    "models/driver.model.js": '''const db = require("../config/db");

const getAvailableDrivers = async () => {
  const { rows } = await db.query("SELECT * FROM drivers WHERE status = 'Available' ORDER BY id ASC");
  return rows;
};

module.exports = { getAvailableDrivers };
''',
    "models/trip.model.js": '''const db = require("../config/db");

const getTrips = async () => {
  const { rows } = await db.query("SELECT * FROM trips ORDER BY id ASC");
  return rows;
};

module.exports = { getTrips };
''',
    "models/maintenance.model.js": '''const db = require("../config/db");

const getActiveMaintenance = async () => {
  const { rows } = await db.query("SELECT * FROM maintenance_logs WHERE status = 'Active' ORDER BY id ASC");
  return rows;
};

module.exports = { getActiveMaintenance };
''',
    "models/fuel.model.js": '''const db = require("../config/db");

const getFuelLogs = async () => {
  const { rows } = await db.query("SELECT * FROM fuel_logs ORDER BY id ASC");
  return rows;
};

module.exports = { getFuelLogs };
''',
    "controllers/auth.controller.js": '''const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const signup = async (req, res, next) => {
  try {
    const { name, email, password, roleId } = req.body;
    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return res.status(400).json({ success: false, message: "Name, email, and password are required" });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({ success: false, message: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.createUser(name, email, passwordHash, roleId || 2);
    return res.status(201).json({ success: true, message: "User created successfully", user });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password?.trim()) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const profile = await User.findById(user.id);
    const token = jwt.sign({ id: profile.id, role: profile.role }, process.env.JWT_SECRET || "transitops-secret-key", { expiresIn: "1d" });
    return res.status(200).json({ success: true, message: "Login successful", token, user: profile });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

module.exports = { signup, login, me };
''',
    "controllers/vehicle.controller.js": '''const db = require("../config/db");
const status = require("../constants/status");

const listVehicles = async (req, res, next) => {
  try {
    const { type, status: filterStatus } = req.query;
    let query = "SELECT * FROM vehicles";
    const values = [];
    const conditions = [];

    if (type) {
      conditions.push(`type ILIKE $${values.length + 1}`);
      values.push(`%${type}%`);
    }

    if (filterStatus) {
      conditions.push(`status = $${values.length + 1}`);
      values.push(filterStatus);
    }

    if (conditions.length) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY id ASC";
    const { rows } = await db.query(query, values);
    res.status(200).json({ success: true, vehicles: rows });
  } catch (error) {
    next(error);
  }
};

const createVehicle = async (req, res, next) => {
  try {
    const { registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status: vehicleStatus } = req.body;
    const { rows } = await db.query(
      `INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [registration_number, name, type, max_load_capacity, odometer || 0, acquisition_cost || 0, vehicleStatus || status.VEHICLE.AVAILABLE]
    );
    res.status(201).json({ success: true, vehicle: rows[0] });
  } catch (error) {
    next(error);
  }
};

const updateVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = [];
    const values = [];
    const allowed = ["registration_number", "name", "type", "max_load_capacity", "odometer", "acquisition_cost", "status"];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = $${values.length + 1}`);
        values.push(req.body[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: "No updates provided" });
    }

    values.push(id);
    const { rows } = await db.query(`UPDATE vehicles SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`, values);
    res.status(200).json({ success: true, vehicle: rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { listVehicles, createVehicle, updateVehicle };
''',
    "controllers/driver.controller.js": '''const db = require("../config/db");
const status = require("../constants/status");

const listDrivers = async (req, res, next) => {
  try {
    const { status: filterStatus } = req.query;
    let query = "SELECT * FROM drivers";
    const values = [];
    const conditions = [];

    if (filterStatus) {
      conditions.push(`status = $${values.length + 1}`);
      values.push(filterStatus);
    }

    if (conditions.length) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY id ASC";
    const { rows } = await db.query(query, values);
    res.status(200).json({ success: true, drivers: rows });
  } catch (error) {
    next(error);
  }
};

const createDriver = async (req, res, next) => {
  try {
    const { name, license_number, license_category, license_expiry, contact_number, safety_score, status: driverStatus } = req.body;
    const { rows } = await db.query(
      `INSERT INTO drivers (name, license_number, license_category, license_expiry, contact_number, safety_score, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name, license_number, license_category, license_expiry, contact_number, safety_score || 100, driverStatus || status.DRIVER.AVAILABLE]
    );
    res.status(201).json({ success: true, driver: rows[0] });
  } catch (error) {
    next(error);
  }
};

const updateDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = [];
    const values = [];
    const allowed = ["name", "license_number", "license_category", "license_expiry", "contact_number", "safety_score", "status"];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = $${values.length + 1}`);
        values.push(req.body[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: "No updates provided" });
    }

    values.push(id);
    const { rows } = await db.query(`UPDATE drivers SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`, values);
    res.status(200).json({ success: true, driver: rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { listDrivers, createDriver, updateDriver };
''',
    "controllers/trip.controller.js": '''const db = require("../config/db");
const status = require("../constants/status");
const { validateCargoWeight, validateLicense } = require("../utils/validators");

const createTrip = async (req, res, next) => {
  try {
    const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance } = req.body;
    const vehicleRes = await db.query("SELECT * FROM vehicles WHERE id = $1", [vehicle_id]);
    const driverRes = await db.query("SELECT * FROM drivers WHERE id = $1", [driver_id]);

    if (!vehicleRes.rows[0] || !driverRes.rows[0]) {
      return res.status(404).json({ success: false, message: "Vehicle or driver not found" });
    }

    if (!validateCargoWeight(cargo_weight, vehicleRes.rows[0].max_load_capacity)) {
      return res.status(400).json({ success: false, message: "Cargo weight exceeds vehicle capacity" });
    }

    const { rows } = await db.query(
      `INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status.TRIP.DRAFT]
    );

    res.status(201).json({ success: true, trip: rows[0] });
  } catch (error) {
    next(error);
  }
};

const dispatchTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tripRes = await db.query("SELECT * FROM trips WHERE id = $1", [id]);
    const trip = tripRes.rows[0];
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }

    const vehicleRes = await db.query("SELECT * FROM vehicles WHERE id = $1", [trip.vehicle_id]);
    const driverRes = await db.query("SELECT * FROM drivers WHERE id = $1", [trip.driver_id]);
    const vehicle = vehicleRes.rows[0];
    const driver = driverRes.rows[0];

    if (vehicle.status !== status.VEHICLE.AVAILABLE || driver.status !== status.DRIVER.AVAILABLE) {
      return res.status(400).json({ success: false, message: "Vehicle or driver is not available" });
    }

    if (!validateLicense(driver.license_expiry)) {
      return res.status(400).json({ success: false, message: "Driver license is expired" });
    }

    await db.query("UPDATE vehicles SET status = $1 WHERE id = $2", [status.VEHICLE.ON_TRIP, trip.vehicle_id]);
    await db.query("UPDATE drivers SET status = $1 WHERE id = $2", [status.DRIVER.ON_TRIP, trip.driver_id]);
    const { rows } = await db.query("UPDATE trips SET status = $1 WHERE id = $2 RETURNING *", [status.TRIP.DISPATCHED, id]);

    res.status(200).json({ success: true, trip: rows[0] });
  } catch (error) {
    next(error);
  }
};

const completeTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { actual_distance, fuel_consumed } = req.body;
    const tripRes = await db.query("SELECT * FROM trips WHERE id = $1", [id]);
    const trip = tripRes.rows[0];
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }

    await db.query("UPDATE vehicles SET status = $1 WHERE id = $2", [status.VEHICLE.AVAILABLE, trip.vehicle_id]);
    await db.query("UPDATE drivers SET status = $1 WHERE id = $2", [status.DRIVER.AVAILABLE, trip.driver_id]);
    const { rows } = await db.query(
      `UPDATE trips SET status = $1, actual_distance = COALESCE($2, actual_distance), fuel_consumed = COALESCE($3, fuel_consumed) WHERE id = $4 RETURNING *`,
      [status.TRIP.COMPLETED, actual_distance, fuel_consumed, id]
    );

    res.status(200).json({ success: true, trip: rows[0] });
  } catch (error) {
    next(error);
  }
};

const cancelTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tripRes = await db.query("SELECT * FROM trips WHERE id = $1", [id]);
    const trip = tripRes.rows[0];
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }

    await db.query("UPDATE vehicles SET status = $1 WHERE id = $2", [status.VEHICLE.AVAILABLE, trip.vehicle_id]);
    await db.query("UPDATE drivers SET status = $1 WHERE id = $2", [status.DRIVER.AVAILABLE, trip.driver_id]);
    const { rows } = await db.query("UPDATE trips SET status = $1 WHERE id = $2 RETURNING *", [status.TRIP.CANCELLED, id]);

    res.status(200).json({ success: true, trip: rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTrip, dispatchTrip, completeTrip, cancelTrip };
''',
    "controllers/maintenance.controller.js": '''const db = require("../config/db");
const status = require("../constants/status");

const createMaintenance = async (req, res, next) => {
  try {
    const { vehicle_id, description, cost } = req.body;
    const { rows } = await db.query(
      `INSERT INTO maintenance_logs (vehicle_id, description, cost, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [vehicle_id, description, cost || 0, status.MAINTENANCE.ACTIVE]
    );
    await db.query("UPDATE vehicles SET status = $1 WHERE id = $2", [status.VEHICLE.IN_SHOP, vehicle_id]);
    res.status(201).json({ success: true, maintenance: rows[0] });
  } catch (error) {
    next(error);
  }
};

const closeMaintenance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const logRes = await db.query("SELECT * FROM maintenance_logs WHERE id = $1", [id]);
    const log = logRes.rows[0];
    if (!log) {
      return res.status(404).json({ success: false, message: "Maintenance log not found" });
    }

    const vehicleRes = await db.query("SELECT * FROM vehicles WHERE id = $1", [log.vehicle_id]);
    const vehicle = vehicleRes.rows[0];
    const nextVehicleStatus = vehicle && vehicle.status === status.VEHICLE.RETIRED ? status.VEHICLE.RETIRED : status.VEHICLE.AVAILABLE;

    await db.query("UPDATE vehicles SET status = $1 WHERE id = $2", [nextVehicleStatus, log.vehicle_id]);
    const { rows } = await db.query("UPDATE maintenance_logs SET status = $1, closed_at = NOW() WHERE id = $2 RETURNING *", [status.MAINTENANCE.CLOSED, id]);
    res.status(200).json({ success: true, maintenance: rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { createMaintenance, closeMaintenance };
''',
    "controllers/fuel.controller.js": '''const db = require("../config/db");

const createFuelLog = async (req, res, next) => {
  try {
    const { vehicle_id, liters, cost, log_date } = req.body;
    const { rows } = await db.query(
      `INSERT INTO fuel_logs (vehicle_id, liters, cost, log_date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [vehicle_id, liters, cost, log_date]
    );
    res.status(201).json({ success: true, fuelLog: rows[0] });
  } catch (error) {
    next(error);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const { vehicle_id, type, amount, expense_date } = req.body;
    const { rows } = await db.query(
      `INSERT INTO expenses (vehicle_id, type, amount, expense_date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [vehicle_id, type, amount, expense_date]
    );
    res.status(201).json({ success: true, expense: rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { createFuelLog, createExpense };
''',
    "controllers/dashboard.controller.js": '''const db = require("../config/db");
const status = require("../constants/status");

const getKpis = async (req, res, next) => {
  try {
    const vehicleRes = await db.query("SELECT COUNT(*)::int AS total FROM vehicles");
    const onTripRes = await db.query("SELECT COUNT(*)::int AS count FROM vehicles WHERE status = $1", [status.VEHICLE.ON_TRIP]);
    const availableRes = await db.query("SELECT COUNT(*)::int AS count FROM vehicles WHERE status = $1", [status.VEHICLE.AVAILABLE]);
    const driverRes = await db.query("SELECT COUNT(*)::int AS total FROM drivers");

    const totalVehicles = Number(vehicleRes.rows[0].total || 0);
    const onTripVehicles = Number(onTripRes.rows[0].count || 0);
    const availableVehicles = Number(availableRes.rows[0].count || 0);
    const totalDrivers = Number(driverRes.rows[0].total || 0);
    const utilization = totalVehicles ? (onTripVehicles / totalVehicles) * 100 : 0;

    res.status(200).json({
      success: true,
      kpis: {
        totalVehicles,
        availableVehicles,
        onTripVehicles,
        totalDrivers,
        fleetUtilizationPercent: Number(utilization.toFixed(2))
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getKpis };
''',
    "controllers/report.controller.js": '''const db = require("../config/db");
const { buildCsv } = require("../utils/csvExport");

const getFuelEfficiency = async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT SUM(actual_distance) AS total_distance, SUM(fuel_consumed) AS total_fuel FROM trips WHERE status = 'Completed'");
    const totalDistance = Number(rows[0].total_distance || 0);
    const totalFuel = Number(rows[0].total_fuel || 0);
    const efficiency = totalFuel ? totalDistance / totalFuel : 0;
    res.status(200).json({ success: true, fuelEfficiency: Number(efficiency.toFixed(2)) });
  } catch (error) {
    next(error);
  }
};

const getOperationalCost = async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT v.id, v.name, COALESCE(SUM(f.cost),0) + COALESCE(m.maintenance_cost,0) AS total_cost
      FROM vehicles v
      LEFT JOIN fuel_logs f ON f.vehicle_id = v.id
      LEFT JOIN (
        SELECT vehicle_id, SUM(cost) AS maintenance_cost FROM maintenance_logs GROUP BY vehicle_id
      ) m ON m.vehicle_id = v.id
      GROUP BY v.id, v.name
      ORDER BY v.id`);
    res.status(200).json({ success: true, operationalCost: rows });
  } catch (error) {
    next(error);
  }
};

const getRoi = async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT v.id, v.name, v.acquisition_cost,
      COALESCE(SUM(f.cost),0) + COALESCE(m.maintenance_cost,0) AS total_cost
      FROM vehicles v
      LEFT JOIN fuel_logs f ON f.vehicle_id = v.id
      LEFT JOIN (
        SELECT vehicle_id, SUM(cost) AS maintenance_cost FROM maintenance_logs GROUP BY vehicle_id
      ) m ON m.vehicle_id = v.id
      GROUP BY v.id, v.name, v.acquisition_cost`);
    const roiRows = rows.map((row) => ({
      ...row,
      roi: Number(row.acquisition_cost) ? ((0 - Number(row.total_cost)) / Number(row.acquisition_cost)) : 0
    }));
    res.status(200).json({ success: true, roi: roiRows });
  } catch (error) {
    next(error);
  }
};

const exportCsv = async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT id, name, status FROM vehicles ORDER BY id");
    const csv = buildCsv(rows, ["id", "name", "status"]);
    res.type("text/csv").send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = { getFuelEfficiency, getOperationalCost, getRoi, exportCsv };
''',
    "routes/auth.routes.js": '''const express = require("express");
const { signup, login, me } = require("../controllers/auth.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.post("/signup", signup);
router.post("/login", login);
router.get("/me", auth, me);

module.exports = router;
''',
    "routes/vehicle.routes.js": '''const express = require("express");
const { listVehicles, createVehicle, updateVehicle } = require("../controllers/vehicle.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.get("/", auth, listVehicles);
router.post("/", auth, roleCheck("Fleet Manager"), createVehicle);
router.put("/:id", auth, roleCheck("Fleet Manager"), updateVehicle);

module.exports = router;
''',
    "routes/driver.routes.js": '''const express = require("express");
const { listDrivers, createDriver, updateDriver } = require("../controllers/driver.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.get("/", auth, listDrivers);
router.post("/", auth, roleCheck("Fleet Manager", "Safety Officer"), createDriver);
router.put("/:id", auth, roleCheck("Fleet Manager", "Safety Officer"), updateDriver);

module.exports = router;
''',
    "routes/trip.routes.js": '''const express = require("express");
const { createTrip, dispatchTrip, completeTrip, cancelTrip } = require("../controllers/trip.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.post("/", auth, createTrip);
router.post("/:id/dispatch", auth, dispatchTrip);
router.post("/:id/complete", auth, completeTrip);
router.post("/:id/cancel", auth, cancelTrip);

module.exports = router;
''',
    "routes/maintenance.routes.js": '''const express = require("express");
const { createMaintenance, closeMaintenance } = require("../controllers/maintenance.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.post("/", auth, roleCheck("Fleet Manager"), createMaintenance);
router.put("/:id/close", auth, roleCheck("Fleet Manager"), closeMaintenance);

module.exports = router;
''',
    "routes/fuel.routes.js": '''const express = require("express");
const { createFuelLog, createExpense } = require("../controllers/fuel.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.post("/", auth, createFuelLog);
router.post("/expense", auth, createExpense);

module.exports = router;
''',
    "routes/dashboard.routes.js": '''const express = require("express");
const { getKpis } = require("../controllers/dashboard.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.get("/kpis", auth, getKpis);

module.exports = router;
''',
    "routes/report.routes.js": '''const express = require("express");
const { getFuelEfficiency, getOperationalCost, getRoi, exportCsv } = require("../controllers/report.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.get("/fuel-efficiency", auth, getFuelEfficiency);
router.get("/operational-cost", auth, getOperationalCost);
router.get("/roi", auth, getRoi);
router.get("/export", auth, exportCsv);

module.exports = router;
''',
    "db/schema.sql": '''DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS fuel_logs CASCADE;
DROP TABLE IF EXISTS maintenance_logs CASCADE;
DROP TABLE IF EXISTS trips CASCADE;
DROP TABLE IF EXISTS drivers CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vehicles (
  id SERIAL PRIMARY KEY,
  registration_number VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  max_load_capacity NUMERIC(10,2) NOT NULL,
  odometer NUMERIC(10,2) DEFAULT 0,
  acquisition_cost NUMERIC(12,2) DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'Available' CHECK (status IN ('Available','On Trip','In Shop','Retired')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE drivers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  license_number VARCHAR(50) UNIQUE NOT NULL,
  license_category VARCHAR(50) NOT NULL,
  license_expiry DATE NOT NULL,
  contact_number VARCHAR(20),
  safety_score NUMERIC(5,2) DEFAULT 100,
  status VARCHAR(20) DEFAULT 'Available' CHECK (status IN ('Available','On Trip','Off Duty','Suspended')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE trips (
  id SERIAL PRIMARY KEY,
  source VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
  driver_id INTEGER NOT NULL REFERENCES drivers(id),
  cargo_weight NUMERIC(10,2) NOT NULL,
  planned_distance NUMERIC(10,2) NOT NULL,
  actual_distance NUMERIC(10,2),
  fuel_consumed NUMERIC(10,2),
  status VARCHAR(20) DEFAULT 'Draft' CHECK (status IN ('Draft','Dispatched','Completed','Cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE maintenance_logs (
  id SERIAL PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
  description VARCHAR(200) NOT NULL,
  cost NUMERIC(10,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active','Closed')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP
);

CREATE TABLE fuel_logs (
  id SERIAL PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
  liters NUMERIC(10,2) NOT NULL,
  cost NUMERIC(10,2) NOT NULL,
  log_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE expenses (
  id SERIAL PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
  type VARCHAR(50) NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  expense_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
''',
    "db/seed.sql": '''INSERT INTO roles (name) VALUES
('Admin'),
('Fleet Manager'),
('Safety Officer'),
('Financial Analyst'),
('Driver')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (name, email, password_hash, role_id)
SELECT 'Administrator', 'admin@transitops.com', '$2b$10$3kQ6fY7T6M9rWQbL1G5Qd.9hmzXNdQy5N1Q0sV7wX4TQ9jHxh94Oq', id
FROM roles WHERE name = 'Admin'
ON CONFLICT (email) DO NOTHING;

INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status)
VALUES
('GJ01AB1234', 'Tata Ace', 'Mini Truck', 1200, 50000, 750000, 'Available'),
('GJ05CD5678', 'Ashok Leyland Dost', 'Light Truck', 2500, 82000, 1250000, 'Available')
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO drivers (name, license_number, license_category, license_expiry, contact_number, safety_score, status)
VALUES
('Rahul Sharma', 'DL123456789', 'LMV', '2030-12-31', '9876543210', 98, 'Available'),
('Amit Patel', 'DL987654321', 'HMV', '2030-08-20', '9876501234', 95, 'Available')
ON CONFLICT (license_number) DO NOTHING;
''',
    ".env": '''PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=transitops
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=transitops-secret-key
SKIP_DB_INIT=false
''',
    ".env.example": '''PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=transitops
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=transitops-secret-key
SKIP_DB_INIT=false
'''
}

for rel_path, content in files.items():
    path = root / rel_path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")

print("Backend files written")
