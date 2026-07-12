const db = require("../config/db");
const status = require("../constants/status");
const { validateCargoWeight, validateLicense } = require("../utils/validators");

const listTrips = async (req, res, next) => {
  try {
    const { status: statusFilter } = req.query;
    let query = "SELECT * FROM trips";
    const conditions = [];
    const values = [];

    if (statusFilter) {
      values.push(statusFilter);
      conditions.push(`status = $${values.length}`);
    }

    if (conditions.length) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY id ASC";
    const { rows } = await db.query(query, values);
    res.status(200).json({ success: true, trips: rows });
  } catch (error) {
    next(error);
  }
};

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

module.exports = { createTrip, dispatchTrip, completeTrip, cancelTrip, listTrips };
