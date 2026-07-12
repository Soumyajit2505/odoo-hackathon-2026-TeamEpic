const express = require("express");
const { getKpis } = require("../controllers/dashboard.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.get("/kpis", auth, getKpis);

module.exports = router;
