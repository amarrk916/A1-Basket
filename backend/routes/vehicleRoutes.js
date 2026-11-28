const express = require("express");
const Vehicle = require("../models/Vehicle");

const router = express.Router();


/* GET ALL VEHICLES */

router.get("/", async (req, res) => {
    try {
        const vehicles = await Vehicle.find()
            .populate(
                "driver",
                "driverId name phone licenseNumber status"
            )
            .sort({ createdAt: -1 });

        res.json(vehicles);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch vehicles",
            error: error.message
        });
    }
});


/* CREATE VEHICLE */

router.post("/", async (req, res) => {
    try {
        const {
            type,
            registrationNumber,
            driver,
            purpose
        } = req.body;

        if (
            !type ||
            !registrationNumber
        ) {
            return res.status(400).json({
                message:
                    "Vehicle type and registration number are required"
            });
        }

        const vehicle = new Vehicle({
            vehicleId: `VEH${Date.now()}`,
            type,
            registrationNumber,
            driver: driver || null,
            purpose:
                purpose || "BOTH",
            status: "AVAILABLE"
        });

        const savedVehicle =
            await vehicle.save();

        const populatedVehicle =
            await Vehicle.findById(
                savedVehicle._id
            ).populate(
                "driver",
                "driverId name phone licenseNumber status"
            );

        res.status(201).json(
            populatedVehicle
        );

    } catch (error) {
        res.status(400).json({
            message: "Failed to create vehicle",
            error: error.message
        });
    }
});


/* UPDATE VEHICLE */

router.patch("/:id", async (req, res) => {
    try {
        const vehicle =
            await Vehicle.findById(
                req.params.id
            );

        if (!vehicle) {
            return res.status(404).json({
                message: "Vehicle not found"
            });
        }

        const {
            type,
            registrationNumber,
            driver,
            purpose
        } = req.body;

        if (type !== undefined)
            vehicle.type = type;

        if (
            registrationNumber !== undefined
        )
            vehicle.registrationNumber =
                registrationNumber;

        if (driver !== undefined)
            vehicle.driver =
                driver || null;

        if (purpose !== undefined)
            vehicle.purpose = purpose;

        const updatedVehicle =
            await vehicle.save();

        const populatedVehicle =
            await Vehicle.findById(
                updatedVehicle._id
            ).populate(
                "driver",
                "driverId name phone licenseNumber status"
            );

        res.json(
            populatedVehicle
        );

    } catch (error) {
        res.status(500).json({
            message: "Failed to update vehicle",
            error: error.message
        });
    }
});


/* UPDATE VEHICLE STATUS */

router.patch(
    "/:id/status",
    async (req, res) => {
        try {
            const {
                status
            } = req.body;

            const allowedStatuses = [
                "AVAILABLE",
                "ASSIGNED",
                "ON TRIP",
                "MAINTENANCE"
            ];

            if (
                !allowedStatuses.includes(
                    status
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid vehicle status"
                });
            }

            const vehicle =
                await Vehicle.findById(
                    req.params.id
                );

            if (!vehicle) {
                return res.status(404).json({
                    message:
                        "Vehicle not found"
                });
            }

            vehicle.status = status;

            const updatedVehicle =
                await vehicle.save();

            const populatedVehicle =
                await Vehicle.findById(
                    updatedVehicle._id
                ).populate(
                    "driver",
                    "driverId name phone licenseNumber status"
                );

            res.json(
                populatedVehicle
            );

        } catch (error) {
            res.status(500).json({
                message:
                    "Failed to update vehicle status",
                error: error.message
            });
        }
    }
);


module.exports = router;