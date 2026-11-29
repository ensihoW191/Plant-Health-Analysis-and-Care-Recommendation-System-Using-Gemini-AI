const express = require("express");
const router = express.Router();

const { registerUser, loginUser, getCurrentUser } = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// Registration route
router.post("/register", registerUser);

// Login route
router.post("/login", loginUser);

// Protected route
router.get("/me", protect, getCurrentUser);

module.exports = router;