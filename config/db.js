const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "transitops",
  password: process.env.DB_PASSWORD || "postgres",
  port: Number(process.env.DB_PORT || 5432)
});

const connect = async () => {
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ PostgreSQL Connected");
    return true;
  } catch (error) {
    console.error("❌ Database Connection Failed");
    console.error(error.message);
    return false;
  }
};

const initializeDatabase = async () => {
  try {
    const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
    const seedPath = path.join(__dirname, "..", "db", "seed.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    const seedSql = fs.readFileSync(seedPath, "utf8");

    await pool.query(schemaSql);
    await pool.query(seedSql);
    console.log("✅ Database schema initialized");
  } catch (error) {
    console.error("⚠ Database initialization skipped or failed");
    console.error(error.message);
  }
};

if (process.env.NODE_ENV !== "test") {
  connect().then((isConnected) => {
    if (isConnected && process.env.SKIP_DB_INIT !== "true") {
      initializeDatabase();
    }
  });
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  connect,
  initializeDatabase
};
