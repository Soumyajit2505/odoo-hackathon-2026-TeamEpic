const express = require("express");
const { createFuelLog, createExpense } = require("../controllers/fuel.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.post("/", auth, createFuelLog);
router.post("/expense", auth, createExpense);

// Browser-friendly GET handlers
router.get('/', (req, res) => res.status(200).json({ success: false, message: 'Use POST /api/fuel-logs to create fuel logs' }));
router.get('/expense', (req, res) => res.status(200).json({ success: false, message: 'Use POST /api/fuel-logs/expense to create an expense' }));

module.exports = router;
