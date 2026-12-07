const express = require("express");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const { normalizeRfidUid } = require("../utils/rfid");
const requireDeviceApiKey = require("../middleware/deviceApiKey");

const router = express.Router();
const RFID_SCAN_COOLDOWN_MS = 15_000;
const authenticateRfidDevice = requireDeviceApiKey("RFID_DEVICE_API_KEY");

function respondWithRfidAttendance(res, attendance, employee, action, statusCode = 200) {
    return res.status(statusCode).json({
        action,
        employee: {
            employeeId: employee.employeeId,
            name: employee.name
        },
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        workingHours: attendance.workingHours
    });
}


/* GET ALL ATTENDANCE */

router.get("/", async (req, res) => {
    try {
        const attendance = await Attendance.find()
            .populate("employee", "employeeId name role department")
            .sort({ date: -1 });

        res.json(attendance);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch attendance",
            error: error.message
        });
    }
});

/* RFID DEVICE CHECK-IN / CHECK-OUT */

router.post("/rfid/scan", authenticateRfidDevice, async (req, res) => {
    try {
        const cardUid = normalizeRfidUid(req.body.cardUid);

        if (!cardUid) {
            return res.status(400).json({
                message: "A valid RFID card UID is required."
            });
        }

        const employee = await Employee.findOne({
            rfidCardUid: cardUid,
            status: "ACTIVE"
        }).select("employeeId name");

        if (!employee) {
            return res.status(404).json({
                message: "No active employee is assigned to this RFID card."
            });
        }

        const now = new Date();
        const startOfDay = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );
        const startOfNextDay = new Date(startOfDay);
        startOfNextDay.setDate(startOfNextDay.getDate() + 1);

        let attendance = await Attendance.findOne({
            employee: employee._id,
            date: {
                $gte: startOfDay,
                $lt: startOfNextDay
            }
        });

        if (!attendance) {
            attendance = new Attendance({
                employee: employee._id,
                date: startOfDay,
                checkIn: now,
                lastRfidScanAt: now,
                status: "PRESENT"
            });

            await attendance.save();
            return respondWithRfidAttendance(
                res,
                attendance,
                employee,
                "CHECK_IN",
                201
            );
        }

        if (attendance.status === "LEAVE") {
            return res.status(409).json({
                message: "Attendance is marked as leave; ask an admin to update it."
            });
        }

        if (
            attendance.lastRfidScanAt &&
            now - attendance.lastRfidScanAt < RFID_SCAN_COOLDOWN_MS
        ) {
            const waitSeconds = Math.ceil(
                (RFID_SCAN_COOLDOWN_MS - (now - attendance.lastRfidScanAt)) / 1000
            );
            return res.status(429).json({
                message: `Card scanned recently. Try again in ${waitSeconds} seconds.`
            });
        }

        if (!attendance.checkIn) {
            attendance.checkIn = now;
            attendance.status = "PRESENT";
            attendance.lastRfidScanAt = now;
            await attendance.save();

            return respondWithRfidAttendance(
                res,
                attendance,
                employee,
                "CHECK_IN"
            );
        }

        if (attendance.checkOut) {
            return res.status(409).json({
                message: "Attendance is already checked out for today."
            });
        }

        attendance.checkOut = now;
        attendance.lastRfidScanAt = now;
        attendance.workingHours = Math.max(
            0,
            Number(((now - attendance.checkIn) / (1000 * 60 * 60)).toFixed(2))
        );
        await attendance.save();

        return respondWithRfidAttendance(
            res,
            attendance,
            employee,
            "CHECK_OUT"
        );
    } catch (error) {
        console.error("RFID attendance scan error:", error);
        res.status(500).json({
            message: "Failed to record RFID attendance."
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
                "employee",
                "employeeId name role department"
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
                    "employee",
                    "employeeId name role department"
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
                    "employee",
                    "employeeId name role department"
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