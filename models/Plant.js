const mongoose = require("mongoose");

// Define the structure of a Plant document
const plantSchema = new mongoose.Schema(
  {
    // User who owns this plant
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Name given to the plant by the user
    nickname: {
      type: String,
      required: true,
      trim: true,
    },

    // Identified plant species
    species: {
      type: String,
      default: "Unknown",
    },

    // Optional notes added by the user
    notes: {
      type: String,
      trim: true,
      default: "",
    },

    // Image URL or storage path
    image: {
      type: String,
      default: "",
    },

    // Watering schedule
    wateringInterval: {
      type: Number,
      default: 7,
      min: [1, "Watering interval must be at least 1 day."],
    },

    lastWatered: {
      type: Date,
      default: null,
    },

    // Sunlight requirements
    sunlight: {
      type: String,
      enum: ["Low", "Indirect", "Direct", "Partial"],
      default: "Indirect",
    },
    // Fertilizing schedule
    fertilizingInterval: {
      type: Number,
      default: 30,
      min: [1, "Fertilizing interval must be at least 1 day."],
    },

    lastFertilized: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Create the Plant model
const Plant = mongoose.model("Plant", plantSchema);

module.exports = Plant;
