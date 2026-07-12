const db = require("../config/db");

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
