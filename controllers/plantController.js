const Plant = require("../models/Plant");

// Add a new plant to the user's collection
const addPlant = async (req, res) => {
  try {
    const { nickname, species, notes, image } = req.body;

    // Check required field
    if (!nickname || !nickname.trim()) {
      return res.status(400).json({
        message: "Please provide a plant name.",
      });
    }

    // Create the plant
    const plant = await Plant.create({
      user: req.userId,
      nickname,
      species,
      notes,
      image,
    });

    res.status(201).json({
      message: "Plant added successfully!",
      plant,
    });
  } catch (error) {
    console.error("Add plant error:", error);

    res.status(500).json({
      message: "Server error while adding plant.",
    });
  }
};

// Get all plants belonging to the logged-in user
const getMyPlants = async (req, res) => {
  try {
    const plants = await Plant.find({
      user: req.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: plants.length,
      plants,
    });
  } catch (error) {
    console.error("Get plants error:", error);

    res.status(500).json({
      message: "Server error while fetching plants.",
    });
  }
};

// Delete a plant belonging to the logged-in user
const deletePlant = async (req, res) => {
  try {
    const plant = await Plant.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!plant) {
      return res.status(404).json({
        message: "Plant not found.",
      });
    }

    res.status(200).json({
      message: "Plant deleted successfully!",
    });
  } catch (error) {
    console.error("Delete plant error:", error);

    res.status(500).json({
      message: "Server error while deleting plant.",
    });
  }
};

// Update a plant belonging to the logged-in user
const updatePlant = async (req, res) => {
  try {
    const {
      nickname,
      species,
      notes,
      image,
      wateringInterval,
      lastWatered,
      sunlight,
      fertilizingInterval,
      lastFertilized,
    } = req.body;

    if (
      nickname === undefined &&
      species === undefined &&
      notes === undefined &&
      image === undefined &&
      wateringInterval === undefined &&
      lastWatered === undefined &&
      sunlight === undefined &&
      fertilizingInterval === undefined &&
      lastFertilized === undefined
    ) {
      return res.status(400).json({
        message: "Please provide at least one field to update.",
      });
    }

    const plant = await Plant.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId,
      },
      {
        ...(nickname !== undefined && { nickname }),
        ...(species !== undefined && { species }),
        ...(notes !== undefined && { notes }),
        ...(image !== undefined && { image }),
        ...(wateringInterval !== undefined && { wateringInterval }),
        ...(lastWatered !== undefined && { lastWatered }),
        ...(sunlight !== undefined && { sunlight }),
        ...(fertilizingInterval !== undefined && { fertilizingInterval }),
        ...(lastFertilized !== undefined && { lastFertilized }),
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!plant) {
      return res.status(404).json({
        message: "Plant not found.",
      });
    }

    res.status(200).json({
      message: "Plant updated successfully!",
      plant,
    });
  } catch (error) {
    console.error("Update plant error:", error);

    res.status(500).json({
      message: "Server error while updating plant.",
    });
  }
};

module.exports = { addPlant, getMyPlants, deletePlant, updatePlant };
