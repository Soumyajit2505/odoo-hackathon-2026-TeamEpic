const express = require("express");
const cors = require("cors");
require("dotenv").config();

const path = require("path");
const db = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const vehicleRoutes = require("./routes/vehicle.routes");
const driverRoutes = require("./routes/driver.routes");
const tripRoutes = require("./routes/trip.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
const fuelRoutes = require("./routes/fuel.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const reportRoutes = require("./routes/report.routes");
const userRoutes = require("./routes/user.routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend static files in /public (optional)
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/fuel-logs", fuelRoutes);
app.use("/api/expenses", fuelRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "TransitOps API is Running" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  const startServer = async () => {
    const connected = await db.connect();
    if (!connected) {
      console.error("Database connection failed. Exiting.");
      process.exit(1);
    }

    if (process.env.SKIP_DB_INIT !== "true") {
      await db.initializeDatabase();
    }

    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  };

  startServer();
}

module.exports = app;
