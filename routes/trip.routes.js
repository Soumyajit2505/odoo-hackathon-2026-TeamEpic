const express = require("express");
const { createTrip, dispatchTrip, completeTrip, cancelTrip, listTrips } = require("../controllers/trip.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.get("/", auth, listTrips);
router.post("/", auth, createTrip);
router.post("/:id/dispatch", auth, dispatchTrip);
router.post("/:id/complete", auth, completeTrip);
router.post("/:id/cancel", auth, cancelTrip);

// Friendly GET responses for browser visits
router.get('/:id/dispatch', (req, res) => res.status(200).json({ success: false, message: 'Use POST to dispatch a trip: POST /api/trips/:id/dispatch' }));
router.get('/:id/complete', (req, res) => res.status(200).json({ success: false, message: 'Use POST to complete a trip: POST /api/trips/:id/complete' }));
router.get('/:id/cancel', (req, res) => res.status(200).json({ success: false, message: 'Use POST to cancel a trip: POST /api/trips/:id/cancel' }));

module.exports = router;
