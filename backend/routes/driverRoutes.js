const express = require("express");
const Driver = require("../models/Driver");

const router = express.Router();


/* GET ALL DRIVERS */

router.get("/", async (req, res) => {
    try {
        const drivers = await Driver.find()
            .sort({ createdAt: -1 });

        res.json(drivers);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch drivers",
            error: error.message
        });
    }
});


/* CREATE DRIVER */

router.post("/", async (req, res) => {
    try {
        const {
            name,
            phone,
            licenseNumber,
            licenseExpiry
        } = req.body;

        if (
            !name ||
            !phone ||
            !licenseNumber ||
            !licenseExpiry
        ) {
            return res.status(400).json({
                message:
                    "Name, phone, license number and license expiry are required"
            });
        }

        const driver = new Driver({
            driverId: `DRV${Date.now()}`,
            name,
            phone,
            licenseNumber,
            licenseExpiry,
            status: "AVAILABLE"
        });

        const savedDriver =
            await driver.save();

        res.status(201).json(
            savedDriver
        );

    } catch (error) {
        res.status(400).json({
            message: "Failed to create driver",
            error: error.message
        });
    }
});


/* UPDATE DRIVER */

router.patch("/:id", async (req, res) => {
    try {
        const driver =
            await Driver.findById(
                req.params.id
            );

        if (!driver) {
            return res.status(404).json({
                message: "Driver not found"
            });
        }

        const {
            name,
            phone,
            licenseNumber,
            licenseExpiry
        } = req.body;

        if (name !== undefined)
            driver.name = name;

        if (phone !== undefined)
            driver.phone = phone;

        if (licenseNumber !== undefined)
            driver.licenseNumber =
                licenseNumber;

        if (licenseExpiry !== undefined)
            driver.licenseExpiry =
                licenseExpiry;

        const updatedDriver =
            await driver.save();

        res.json(updatedDriver);

    } catch (error) {
        res.status(500).json({
            message: "Failed to update driver",
            error: error.message
        });
    }
});


/* UPDATE DRIVER STATUS */

router.patch(
    "/:id/status",
    async (req, res) => {
        try {
            const { status } = req.body;

            const allowedStatuses = [
                "AVAILABLE",
                "ASSIGNED",
                "INACTIVE"
            ];

            if (
                !allowedStatuses.includes(
                    status
                )
            ) {
                return res.status(400).json({
                    message:
                        "Invalid driver status"
                });
            }

            const driver =
                await Driver.findById(
                    req.params.id
                );

            if (!driver) {
                return res.status(404).json({
                    message:
                        "Driver not found"
                });
            }

            driver.status = status;

            const updatedDriver =
                await driver.save();

            res.json(updatedDriver);

        } catch (error) {
            res.status(500).json({
                message:
                    "Failed to update driver status",
                error: error.message
            });
        }
    }
);


module.exports = router;