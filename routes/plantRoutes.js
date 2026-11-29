const express = require("express");
const router = express.Router();

const { addPlant, getMyPlants, deletePlant, updatePlant } = require("../controllers/plantController");
const protect = require("../middleware/authMiddleware");

// Add a plant (only accessible to logged-in users)
router.post("/", protect, addPlant);

// Get all plants belonging to the logged-in user
router.get("/", protect, getMyPlants);

// Delete a plant
router.delete("/:id", protect, deletePlant);

// Update a plant
router.put("/:id", protect, updatePlant);

module.exports = router;