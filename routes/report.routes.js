const express = require("express");
const { getFuelEfficiency, getOperationalCost, getRoi, exportCsv } = require("../controllers/report.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.get("/fuel-efficiency", auth, getFuelEfficiency);
router.get("/operational-cost", auth, getOperationalCost);
router.get("/roi", auth, getRoi);
router.get("/export", auth, exportCsv);

module.exports = router;
