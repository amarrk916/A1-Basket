const mongoose = require("mongoose");

const gpsLocationSchema = new mongoose.Schema(
    {
        vehicle: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            required: true
        },

        latitude: {
            type: Number,
            required: true
        },

        longitude: {
            type: Number,
            required: true
        },

        speed: {
            type: Number,
            default: 0
        },

        timestamp: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

gpsLocationSchema.index({ vehicle: 1, timestamp: -1 });

module.exports = mongoose.model(
    "GPSLocation",
    gpsLocationSchema
);