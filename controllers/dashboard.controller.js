const db = require("../config/db");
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
