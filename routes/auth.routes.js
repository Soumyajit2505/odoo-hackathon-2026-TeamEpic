const express = require("express");
const { signup, login, me } = require("../controllers/auth.controller");
const auth = require("../middleware/auth");

const router = express.Router();
router.post("/signup", signup);
router.post("/login", login);
router.get("/me", auth, me);

// Helpful browser-friendly GET handlers (explain method expected)
router.get('/signup', (req, res) => {
	res.status(200).json({ success: false, message: "Use POST /api/auth/signup with JSON body {name,email,password}" });
});

router.get('/login', (req, res) => {
	res.status(200).json({ success: false, message: "Use POST /api/auth/login with JSON body {email,password}" });
});

module.exports = router;
