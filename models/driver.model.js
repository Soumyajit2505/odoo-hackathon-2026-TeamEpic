const db = require("../config/db");

const getAvailableDrivers = async () => {
  const { rows } = await db.query("SELECT * FROM drivers WHERE status = 'Available' ORDER BY id ASC");
  return rows;
};

module.exports = { getAvailableDrivers };
