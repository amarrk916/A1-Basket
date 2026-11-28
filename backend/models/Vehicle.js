const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
    {
        vehicleId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        type: {
            type: String,
            enum: ["BIKE", "TEMPO"],
            required: true
        },

        registrationNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        driver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Driver",
            default: null
        },

        status: {
            type: String,
            enum: [
                "AVAILABLE",
                "ASSIGNED",
                "ON TRIP",
                "MAINTENANCE"
            ],
            default: "AVAILABLE"
        },

        purpose: {
            type: String,
            enum: [
                "HOME DELIVERY",
                "MARKET PROCUREMENT",
                "BOTH"
            ],
            default: "BOTH"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Vehicle",
    vehicleSchema
);