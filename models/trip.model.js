const db = require("../config/db");

const getTrips = async () => {
  const { rows } = await db.query("SELECT * FROM trips ORDER BY id ASC");
  return rows;
};

module.exports = { getTrips };
