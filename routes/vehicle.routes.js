const express = require("express");
const { listVehicles, createVehicle, updateVehicle } = require("../controllers/vehicle.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.get("/", auth, listVehicles);
router.post("/", auth, roleCheck("Fleet Manager"), createVehicle);
router.put("/:id", auth, roleCheck("Fleet Manager"), updateVehicle);

// Helpful GET for create/update endpoints
router.get('/:id', (req, res) => res.status(200).json({ success: false, message: 'Use PUT /api/vehicles/:id to update a vehicle' }));
router.get('/create', (req, res) => res.status(200).json({ success: false, message: 'Use POST /api/vehicles with JSON body to create a vehicle' }));

module.exports = router;
