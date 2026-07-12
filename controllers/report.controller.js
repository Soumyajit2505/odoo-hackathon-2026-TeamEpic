const db = require("../config/db");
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
      GROUP BY v.id, v.name, m.maintenance_cost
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
      GROUP BY v.id, v.name, v.acquisition_cost, m.maintenance_cost`);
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
