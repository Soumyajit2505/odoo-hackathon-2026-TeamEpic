const db = require("../config/db");

const getActiveMaintenance = async () => {
  const { rows } = await db.query("SELECT * FROM maintenance_logs WHERE status = 'Active' ORDER BY id ASC");
  return rows;
};

module.exports = { getActiveMaintenance };
