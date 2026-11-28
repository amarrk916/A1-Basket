const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
    {
        driverId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        licenseNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        licenseExpiry: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: [
                "AVAILABLE",
                "ASSIGNED",
                "INACTIVE"
            ],
            default: "AVAILABLE"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Driver",
    driverSchema
);