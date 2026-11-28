const express = require("express");
const GPSLocation = require("../models/GPSLocation");
const Vehicle = require("../models/Vehicle");

const router = express.Router();


/* =========================================================
   GET ALL LATEST GPS LOCATIONS
========================================================= */

router.get("/", async (req, res) => {
    try {
        const locations =
            await GPSLocation.find()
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
                )
                .sort({
                    timestamp: -1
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


/* =========================================================
   ADD GPS LOCATION
========================================================= */

router.post("/", async (req, res) => {

    try {

        const {
            vehicleId,
            latitude,
            longitude,
            speed
        } = req.body;


        /* CHECK REQUIRED DATA */

        if (
            !vehicleId ||
            latitude === undefined ||
            longitude === undefined
        ) {

            return res.status(400).json({
                message:
                    "Vehicle ID, latitude and longitude are required"
            });

        }


        /* CHECK VEHICLE */

        const vehicle =
            await Vehicle.findById(
                vehicleId
            );

        if (!vehicle) {

            return res.status(404).json({
                message:
                    "Vehicle not found"
            });

        }


        /* CREATE GPS RECORD */

        const location =
            new GPSLocation({

                vehicle:
                    vehicle._id,

                latitude:
                    Number(latitude),

                longitude:
                    Number(longitude),

                speed:
                    speed !== undefined
                        ? Number(speed)
                        : 0,

                timestamp:
                    new Date()

            });


        const savedLocation =
            await location.save();


        /* RETURN POPULATED DATA */

        const populatedLocation =
            await GPSLocation.findById(
                savedLocation._id
            )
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


        res.status(201).json(
            populatedLocation
        );


    } catch (error) {

        console.error(
            "GPS location error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to save GPS location",
            error: error.message
        });

    }
});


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