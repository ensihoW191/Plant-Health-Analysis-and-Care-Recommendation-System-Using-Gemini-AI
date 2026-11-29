const mongoose = require("mongoose");
const Plant = require("../models/Plant");
const PlantAnalysis = require("../models/PlantAnalysis");

// Save a new plant analysis
const saveAnalysis = async (req, res) => {
    try {
        const { plantId, analysisResult, image } = req.body;

        // Validate required fields
        if (!plantId || !analysisResult) {
            return res.status(400).json({
                message: "Please provide plant ID and analysis result."
            });
        }

        // Validate MongoDB plant ID
        if (!mongoose.Types.ObjectId.isValid(plantId)) {
            return res.status(400).json({
                message: "Invalid plant ID."
            });
        }

        // Check whether the plant belongs to the logged-in user
        const plant = await Plant.findOne({
            _id: plantId,
            user: req.userId
        });

        if (!plant) {
            return res.status(404).json({
                message: "Plant not found."
            });
        }

        // Save the analysis
        const analysis = await PlantAnalysis.create({
            plant: plant._id,
            user: req.userId,
            analysisResult,
            image
        });

        res.status(201).json({
            message: "Plant analysis saved successfully!",
            analysis
        });

    } catch (error) {
        console.error("Save analysis error:", error);

        res.status(500).json({
            message: "Server error while saving analysis."
        });
    }
};

// Get analysis history for a particular plant
const getPlantAnalyses = async (req, res) => {
    try {
        const { plantId } = req.params;

        // Validate MongoDB plant ID
        if (!mongoose.Types.ObjectId.isValid(plantId)) {
            return res.status(400).json({
                message: "Invalid plant ID."
            });
        }

        // Check whether the plant belongs to the logged-in user
        const plant = await Plant.findOne({
            _id: plantId,
            user: req.userId
        });

        if (!plant) {
            return res.status(404).json({
                message: "Plant not found."
            });
        }

        // Retrieve all analyses for this plant
        const analyses = await PlantAnalysis.find({
            plant: plantId,
            user: req.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            count: analyses.length,
            analyses
        });

    } catch (error) {
        console.error("Get analysis history error:", error);

        res.status(500).json({
            message: "Server error while fetching analysis history."
        });
    }
};

module.exports = { saveAnalysis, getPlantAnalyses };