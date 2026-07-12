const db = require("../config/db");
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
