const db = require("../config/db");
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
