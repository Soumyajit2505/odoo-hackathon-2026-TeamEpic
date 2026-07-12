const db = require("../config/db");

const getFuelLogs = async () => {
  const { rows } = await db.query("SELECT * FROM fuel_logs ORDER BY id ASC");
  return rows;
};

module.exports = { getFuelLogs };
