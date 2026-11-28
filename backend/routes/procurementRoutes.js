const express = require("express");
const Procurement = require("../models/Procurement");
const Vehicle = require("../models/Vehicle");
const Driver = require("../models/Driver");

const router = express.Router();


/* =========================================================
   GET ALL PROCUREMENT REQUESTS
========================================================= */

router.get("/", async (req, res) => {
    try {
        const procurements = await Procurement.find()
            .populate(
                "products.productId",
                "productId name category price quantity minimumStock"
            )
            .populate(
                {
                    path: "vehicle",
                    select:
                        "vehicleId type registrationNumber driver status purpose",
                    populate: {
                        path: "driver",
                        select:
                            "driverId name phone licenseNumber status"
                    }
                }
            )
            .sort({ createdAt: -1 });

        res.json(procurements);

    } catch (error) {
        res.status(500).json({
            message:
                "Failed to fetch procurement requests",
            error: error.message
        });
    }
});


/* =========================================================
   CREATE PROCUREMENT REQUEST
========================================================= */

router.post("/", async (req, res) => {
    try {
        const { products } = req.body;

        if (
            !products ||
            products.length === 0
        ) {
            return res.status(400).json({
                message:
                    "At least one product is required"
            });
        }

        const procurement =
            new Procurement({
                procurementId:
                    `PROC${Date.now()}`,

                products,

                status: "PENDING"
            });

        const savedProcurement =
            await procurement.save();

        const populatedProcurement =
            await Procurement.findById(
                savedProcurement._id
            )
                .populate(
                    "products.productId",
                    "productId name category price quantity minimumStock"
                )
                .populate(
                    {
                        path: "vehicle",
                        select:
                            "vehicleId type registrationNumber driver status purpose",
                        populate: {
                            path: "driver",
                            select:
                                "driverId name phone licenseNumber status"
                        }
                    }
                );

        res.status(201).json(
            populatedProcurement
        );

    } catch (error) {
        res.status(400).json({
            message:
                "Failed to create procurement request",
            error: error.message
        });
    }
});


/* =========================================================
   ASSIGN TEMPO + DRIVER
========================================================= */

router.patch(
    "/:id/assign",
    async (req, res) => {

        try {

            const { vehicleId } =
                req.body;

            if (!vehicleId) {
                return res.status(400).json({
                    message:
                        "Vehicle ID is required"
                });
            }


            /* FIND PROCUREMENT */

            const procurement =
                await Procurement.findById(
                    req.params.id
                );

            if (!procurement) {
                return res.status(404).json({
                    message:
                        "Procurement request not found"
                });
            }


            /* CHECK PROCUREMENT STATUS */

            if (
                procurement.status !==
                    "PENDING" &&
                procurement.status !==
                    "ASSIGNED"
            ) {

                return res.status(400).json({
                    message:
                        "Vehicle can only be assigned to a pending procurement request"
                });

            }


            /* FIND VEHICLE */

            const vehicle =
                await Vehicle.findById(
                    vehicleId
                ).populate(
                    "driver"
                );

            if (!vehicle) {

                return res.status(404).json({
                    message:
                        "Vehicle not found"
                });

            }


            /* ONLY TEMPO */

            if (
                vehicle.type !==
                "TEMPO"
            ) {

                return res.status(400).json({
                    message:
                        "Only TEMPO vehicles can be used for market procurement"
                });

            }


            /* VEHICLE MUST BE AVAILABLE */

            if (
                vehicle.status !==
                "AVAILABLE"
            ) {

                return res.status(400).json({
                    message:
                        "Vehicle is not available"
                });

            }


            /* VEHICLE MUST HAVE DRIVER */

            if (!vehicle.driver) {

                return res.status(400).json({
                    message:
                        "This vehicle does not have a driver assigned"
                });

            }


            /* DRIVER MUST BE AVAILABLE */

            if (
                vehicle.driver.status !==
                "AVAILABLE"
            ) {

                return res.status(400).json({
                    message:
                        "The assigned driver is not available"
                });

            }


            /* SAVE PROCUREMENT */

            procurement.vehicle =
                vehicle._id;

            procurement.driver =
                vehicle.driver.name;

            procurement.status =
                "ASSIGNED";

            await procurement.save();


            /* UPDATE VEHICLE */

            vehicle.status =
                "ASSIGNED";

            await vehicle.save();


            /* UPDATE DRIVER */

            await Driver.findByIdAndUpdate(
                vehicle.driver._id,
                {
                    status: "ASSIGNED"
                }
            );


            /* GET UPDATED PROCUREMENT */

            const updatedProcurement =
                await Procurement.findById(
                    procurement._id
                )
                    .populate(
                        "products.productId",
                        "productId name category price quantity minimumStock"
                    )
                    .populate(
                        {
                            path: "vehicle",
                            select:
                                "vehicleId type registrationNumber driver status purpose",
                            populate: {
                                path: "driver",
                                select:
                                    "driverId name phone licenseNumber status"
                            }
                        }
                    );


            res.json(
                updatedProcurement
            );


        } catch (error) {

            console.error(
                "Assign procurement error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to assign procurement vehicle",
                error: error.message
            });

        }
    }
);


/* =========================================================
   UPDATE PROCUREMENT STATUS
========================================================= */

router.patch(
    "/:id/status",
    async (req, res) => {

        try {

            const { status } =
                req.body;


            /* VALID STATUSES */

            const allowedStatuses = [
                "PENDING",
                "ASSIGNED",
                "IN PROGRESS",
                "COMPLETED"
            ];

            if (
                !allowedStatuses.includes(
                    status
                )
            ) {

                return res.status(400).json({
                    message:
                        "Invalid procurement status"
                });

            }


            /* FIND PROCUREMENT */

            const procurement =
                await Procurement.findById(
                    req.params.id
                );

            if (!procurement) {

                return res.status(404).json({
                    message:
                        "Procurement request not found"
                });

            }


            /* SAVE NEW STATUS */

            procurement.status =
                status;


            /* COMPLETION DATE */

            if (
                status ===
                "COMPLETED"
            ) {

                procurement.completedDate =
                    new Date();

            }


            await procurement.save();


            /* =================================================
               VEHICLE + DRIVER STATUS MANAGEMENT
            ================================================= */

            if (
                procurement.vehicle
            ) {

                const vehicle =
                    await Vehicle.findById(
                        procurement.vehicle
                    ).populate(
                        "driver"
                    );


                if (vehicle) {


                    /* -----------------------------------------
                       PROCUREMENT STARTED
                    ----------------------------------------- */

                    if (
                        status ===
                        "IN PROGRESS"
                    ) {

                        /* Vehicle is on trip */

                        vehicle.status =
                            "ON TRIP";


                        await vehicle.save();


                        /* Driver is busy */

                        if (
                            vehicle.driver
                        ) {

                            await Driver.findByIdAndUpdate(
                                vehicle.driver._id,
                                {
                                    status:
                                        "ASSIGNED"
                                }
                            );

                        }

                    }


                    /* -----------------------------------------
                       PROCUREMENT COMPLETED
                    ----------------------------------------- */

                    if (
                        status ===
                        "COMPLETED"
                    ) {

                        /* Vehicle becomes available */

                        vehicle.status =
                            "AVAILABLE";


                        await vehicle.save();


                        /* Driver becomes available */

                        if (
                            vehicle.driver
                        ) {

                            await Driver.findByIdAndUpdate(
                                vehicle.driver._id,
                                {
                                    status:
                                        "AVAILABLE"
                                }
                            );

                        }

                    }

                }

            }


            /* GET UPDATED PROCUREMENT */

            const updatedProcurement =
                await Procurement.findById(
                    procurement._id
                )
                    .populate(
                        "products.productId",
                        "productId name category price quantity minimumStock"
                    )
                    .populate(
                        {
                            path: "vehicle",
                            select:
                                "vehicleId type registrationNumber driver status purpose",
                            populate: {
                                path: "driver",
                                select:
                                    "driverId name phone licenseNumber status"
                            }
                        }
                    );


            res.json(
                updatedProcurement
            );


        } catch (error) {

            console.error(
                "Update procurement status error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update procurement status",
                error: error.message
            });

        }
    }
);


module.exports = router;