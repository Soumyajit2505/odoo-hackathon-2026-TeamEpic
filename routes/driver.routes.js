const express = require("express");
const { listDrivers, createDriver, updateDriver } = require("../controllers/driver.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.get("/", auth, listDrivers);
router.post("/", auth, roleCheck("Fleet Manager", "Safety Officer"), createDriver);
router.put("/:id", auth, roleCheck("Fleet Manager", "Safety Officer"), updateDriver);

// Browser-friendly GET notes
router.get('/:id', (req, res) => res.status(200).json({ success: false, message: 'Use PUT /api/drivers/:id to update a driver' }));
router.get('/create', (req, res) => res.status(200).json({ success: false, message: 'Use POST /api/drivers with JSON body to create a driver' }));

module.exports = router;
