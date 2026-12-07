const express = require("express");
const mongoose = require("mongoose");
const GPSLocation = require("../models/GPSLocation");
const Vehicle = require("../models/Vehicle");
const requireDeviceApiKey = require("../middleware/deviceApiKey");

const router = express.Router();
const authenticateGpsDevice = requireDeviceApiKey("GPS_DEVICE_API_KEY");

function parseFiniteNumber(value) {
    if (
        (typeof value !== "number" && typeof value !== "string") ||
        (typeof value === "string" && value.trim() === "")
    ) {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

async function saveDeviceLocation(req, res) {
    try {
        const {
            vehicleId,
            latitude: latitudeValue,
            longitude: longitudeValue,
            speed: speedValue
        } = req.body || {};
        const latitude = parseFiniteNumber(latitudeValue);
        const longitude = parseFiniteNumber(longitudeValue);
        const speed = speedValue === undefined
            ? 0
            : parseFiniteNumber(speedValue);

        if (!mongoose.isObjectIdOrHexString(vehicleId)) {
            return res.status(400).json({
                message: "A valid vehicle ID is required."
            });
        }

        if (
            latitude === null ||
            latitude < -90 ||
            latitude > 90 ||
            longitude === null ||
            longitude < -180 ||
            longitude > 180
        ) {
            return res.status(400).json({
                message: "Latitude or longitude is outside the valid range."
            });
        }

        if (speed === null || speed < 0) {
            return res.status(400).json({
                message: "Speed must be a non-negative number."
            });
        }

        const vehicle = await Vehicle.findById(vehicleId).select("_id");
        if (!vehicle) {
            return res.status(404).json({
                message: "Vehicle not found."
            });
        }

        const location = await GPSLocation.create({
            vehicle: vehicle._id,
            latitude,
            longitude,
            speed,
            timestamp: new Date()
        });

        return res.status(201).json({
            vehicleId: vehicle._id,
            latitude: location.latitude,
            longitude: location.longitude,
            speed: location.speed,
            timestamp: location.timestamp
        });
    } catch (error) {
        console.error("GPS device location error:", error);
        return res.status(500).json({
            message: "Failed to save GPS location."
        });
    }
}


/* =========================================================
   GET ALL LATEST GPS LOCATIONS
========================================================= */

router.get("/", async (req, res) => {
    try {
        const latestLocations = await GPSLocation.aggregate([
            {
                $sort: {
                    vehicle: 1,
                    timestamp: -1
                }
            },
            {
                $group: {
                    _id: "$vehicle",
                    location: { $first: "$$ROOT" }
                }
            },
            {
                $replaceRoot: {
                    newRoot: "$location"
                }
            },
            {
                $sort: {
                    timestamp: -1
                }
            }
        ]);
        const locations = await GPSLocation.populate(latestLocations, {
            path: "vehicle",
            select: "vehicleId type registrationNumber driver status purpose",
            populate: {
                path: "driver",
                select: "driverId name phone status"
            }
        });

        res.json(locations);

    } catch (error) {

        res.status(500).json({
            message:
                "Failed to fetch GPS locations",
            error: error.message
        });

    }
});


/* =========================================================
   GET GPS HISTORY FOR ONE VEHICLE
========================================================= */

router.get(
    "/vehicle/:vehicleId",
    async (req, res) => {

        try {

            const locations =
                await GPSLocation.find({
                    vehicle:
                        req.params.vehicleId
                })
                    .sort({
                        timestamp: -1
                    })
                    .limit(100);

            res.json(locations);

        } catch (error) {

            res.status(500).json({
                message:
                    "Failed to fetch vehicle GPS history",
                error: error.message
            });

        }
    }
);


/* Device writes require the dedicated GPS key, including the legacy URL. */
router.post("/device", authenticateGpsDevice, saveDeviceLocation);

router.post("/", authenticateGpsDevice, saveDeviceLocation);


/* =========================================================
   GET LATEST LOCATION OF ONE VEHICLE
========================================================= */

router.get(
    "/vehicle/:vehicleId/latest",
    async (req, res) => {

        try {

            const location =
                await GPSLocation.findOne({
                    vehicle:
                        req.params.vehicleId
                })
                    .sort({
                        timestamp: -1
                    })
                    .populate(
                        {
                            path: "vehicle",
                            select:
                                "vehicleId type registrationNumber driver status purpose",
                            populate: {
                                path: "driver",
                                select:
                                    "driverId name phone status"
                            }
                        }
                    );


            if (!location) {

                return res.status(404).json({
                    message:
                        "No GPS location found for this vehicle"
                });

            }


            res.json(location);


        } catch (error) {

            res.status(500).json({
                message:
                    "Failed to fetch latest GPS location",
                error: error.message
            });

        }
    }
);


module.exports = router;