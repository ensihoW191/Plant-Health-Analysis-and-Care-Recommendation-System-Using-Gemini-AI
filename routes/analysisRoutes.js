const express = require("express");
const router = express.Router();

const {
    saveAnalysis,
    getPlantAnalyses
} = require("../controllers/analysisController");const protect = require("../middleware/authMiddleware");

// Save a new plant analysis
router.post("/", protect, saveAnalysis);

// Get analysis history for a particular plant
router.get("/:plantId", protect, getPlantAnalyses);

module.exports = router;