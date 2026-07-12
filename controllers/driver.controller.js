const db = require("../config/db");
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
