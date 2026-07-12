const express = require("express");
const { listUsers } = require("../controllers/user.controller");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

const router = express.Router();
router.get("/", auth, roleCheck("Fleet Manager"), listUsers);

module.exports = router;
