const express = require("express");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");

const router = express.Router();


/* GET ALL ATTENDANCE */

router.get("/", async (req, res) => {
    try {
        const attendance = await Attendance.find()
            .populate("employee")
            .sort({ date: -1 });

        res.json(attendance);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch attendance",
            error: error.message
        });
    }
});


/* CREATE ATTENDANCE */

router.post("/", async (req, res) => {
    try {
        const {
            employeeId,
            date,
            status
        } = req.body;

        if (!employeeId || !date) {
            return res.status(400).json({
                message:
                    "Employee and date are required"
            });
        }

        const employee =
            await Employee.findById(
                employeeId
            );

        if (!employee) {
            return res.status(404).json({
                message:
                    "Employee not found"
            });
        }

        const startOfDay =
            new Date(date);

        startOfDay.setHours(
            0,
            0,
            0,
            0
        );

        const endOfDay =
            new Date(date);

        endOfDay.setHours(
            23,
            59,
            59,
            999
        );

        const existing =
            await Attendance.findOne({
                employee: employeeId,
                date: {
                    $gte: startOfDay,
                    $lte: endOfDay
                }
            });

        if (existing) {
            return res.status(400).json({
                message:
                    "Attendance already exists for this employee on this date"
            });
        }

        const attendance =
            new Attendance({
                employee: employeeId,
                date: startOfDay,
                status:
                    status || "PRESENT"
            });

        const savedAttendance =
            await attendance.save();

        const populatedAttendance =
            await savedAttendance.populate(
                "employee"
            );

        res.status(201).json(
            populatedAttendance
        );

    } catch (error) {
        res.status(400).json({
            message:
                "Failed to create attendance",
            error: error.message
        });
    }
});


/* CHECK IN */

router.patch(
    "/:id/check-in",
    async (req, res) => {
        try {
            const attendance =
                await Attendance.findById(
                    req.params.id
                );

            if (!attendance) {
                return res.status(404).json({
                    message:
                        "Attendance record not found"
                });
            }

            if (attendance.checkIn) {
                return res.status(400).json({
                    message:
                        "Employee is already checked in"
                });
            }

            attendance.checkIn =
                new Date();

            const updated =
                await attendance.save();

            const populated =
                await updated.populate(
                    "employee"
                );

            res.json(populated);

        } catch (error) {
            res.status(500).json({
                message:
                    "Failed to check in employee",
                error: error.message
            });
        }
    }
);


/* CHECK OUT */

router.patch(
    "/:id/check-out",
    async (req, res) => {
        try {
            const attendance =
                await Attendance.findById(
                    req.params.id
                );

            if (!attendance) {
                return res.status(404).json({
                    message:
                        "Attendance record not found"
                });
            }

            if (!attendance.checkIn) {
                return res.status(400).json({
                    message:
                        "Employee must check in first"
                });
            }

            if (attendance.checkOut) {
                return res.status(400).json({
                    message:
                        "Employee is already checked out"
                });
            }

            attendance.checkOut =
                new Date();

            const difference =
                attendance.checkOut -
                attendance.checkIn;

            attendance.workingHours =
                Number(
                    (
                        difference /
                        (1000 * 60 * 60)
                    ).toFixed(2)
                );

            const updated =
                await attendance.save();

            const populated =
                await updated.populate(
                    "employee"
                );

            res.json(populated);

        } catch (error) {
            res.status(500).json({
                message:
                    "Failed to check out employee",
                error: error.message
            });
        }
    }
);


module.exports = router;