const db = require("../config/db");

const getAvailableVehicles = async () => {
  const { rows } = await db.query("SELECT * FROM vehicles WHERE status = 'Available' ORDER BY id ASC");
  return rows;
};

module.exports = { getAvailableVehicles };
