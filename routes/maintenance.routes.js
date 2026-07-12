const express = require("express");
const { createMaintenance, closeMaintenance } = require("../controllers/maintenance.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.post("/", auth, roleCheck("Fleet Manager"), createMaintenance);
router.put("/:id/close", auth, roleCheck("Fleet Manager"), closeMaintenance);

// GET helper: explain method
router.get('/:id/close', (req, res) => res.status(200).json({ success: false, message: 'Use PUT /api/maintenance/:id/close to close a maintenance log' }));

module.exports = router;
