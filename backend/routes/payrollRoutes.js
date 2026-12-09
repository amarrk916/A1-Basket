const express = require("express");
const Payroll = require("../models/Payroll");
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const mongoose = require("mongoose");
const { authenticateToken, allowRoles } = require("../middleware/authMiddleware");
const { calculatePayroll } = require("../utils/payrollCalculation");

const router = express.Router();

router.use(authenticateToken, allowRoles("OWNER", "ADMIN"));

function getMonthRange(month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        return null;
    }

    const [year, monthNumber] = month.split("-").map(Number);
    return {
        start: new Date(Date.UTC(year, monthNumber - 1, 1)),
        end: new Date(Date.UTC(year, monthNumber, 1))
    };
}

async function buildPayrollPreview(employeeId, month) {
    if (!mongoose.isValidObjectId(employeeId)) {
        return { error: "A valid employee is required.", status: 400 };
    }

    const range = getMonthRange(month);
    if (!range) {
        return { error: "Month must use the YYYY-MM format.", status: 400 };
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
        return { error: "Employee not found.", status: 404 };
    }

    const attendance = await Attendance.find({
        employee: employeeId,
        date: { $gte: range.start, $lt: range.end }
    }).select("workingHours");

    const workedHours = attendance.reduce(
        (total, record) => total + Number(record.workingHours || 0),
        0
    );

    return {
        employee,
        month,
        ...calculatePayroll({
            monthlySalary: employee.salary,
            workedHours
        })
    };
}

/* GET ALL PAYROLL RECORDS */

router.get("/", async (req, res) => {
    try {
        const payrolls = await Payroll.find()
            .populate("employee")
            .sort({ createdAt: -1 });

        res.json(payrolls);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch payroll records",
            error: error.message
        });
    }
});

router.get("/preview", async (req, res) => {
    try {
        const preview = await buildPayrollPreview(
            req.query.employeeId,
            req.query.month
        );

        if (preview.error) {
            return res.status(preview.status).json({ message: preview.error });
        }

        res.json({
            employee: {
                _id: preview.employee._id,
                employeeId: preview.employee.employeeId,
                name: preview.employee.name
            },
            month: preview.month,
            basicSalary: Number(preview.employee.salary),
            expectedHours: preview.expectedHours,
            exemptHours: preview.exemptHours,
            workedHours: preview.workedHours,
            deductionHours: preview.deductionHours,
            overtimeHours: preview.overtimeHours,
            hourlyRate: preview.hourlyRate,
            deduction: preview.deduction
        });
    } catch (error) {
        console.error("Payroll preview error:", error);
        res.status(500).json({ message: "Failed to calculate payroll preview." });
    }
});


/* CREATE PAYROLL */

router.post("/", async (req, res) => {
    try {
        const { employeeId, month, allowance } = req.body;

        if (!employeeId || !month) {
            return res.status(400).json({
                message: "Employee and month are required."
            });
        }

        const totalAllowance = Number(allowance || 0);
        if (!Number.isFinite(totalAllowance) || totalAllowance < 0) {
            return res.status(400).json({
                message: "Extra pay must be a valid non-negative amount."
            });
        }

        const preview = await buildPayrollPreview(employeeId, month);
        if (preview.error) {
            return res.status(preview.status).json({ message: preview.error });
        }

        const existingPayroll = await Payroll.findOne({
            employee: employeeId,
            month
        });
        if (existingPayroll) {
            return res.status(400).json({
                message: "Payroll already exists for this employee and month."
            });
        }

        const basicSalary = Number(preview.employee.salary);
        const netSalary = basicSalary + totalAllowance - preview.deduction;
        const payroll = new Payroll({
            payrollId: `PAY${Date.now()}`,
            employee: employeeId,
            month,
            basicSalary,
            allowance: totalAllowance,
            deduction: preview.deduction,
            workedHours: preview.workedHours,
            expectedHours: preview.expectedHours,
            exemptHours: preview.exemptHours,
            deductionHours: preview.deductionHours,
            overtimeHours: preview.overtimeHours,
            hourlyRate: preview.hourlyRate,
            netSalary,
            paymentStatus: "PENDING"
        });

        const savedPayroll =
            await payroll.save();

        const populatedPayroll =
            await savedPayroll.populate(
                "employee"
            );

        res.status(201).json(
            populatedPayroll
        );

    } catch (error) {
        res.status(400).json({
            message:
                "Failed to create payroll",
            error: error.message
        });
    }
});


/* MARK PAYROLL AS PAID */

router.patch(
    "/:id/pay",
    async (req, res) => {
        try {
            const payroll =
                await Payroll.findById(
                    req.params.id
                );

            if (!payroll) {
                return res.status(404).json({
                    message:
                        "Payroll record not found"
                });
            }

            payroll.paymentStatus = "PAID";
            payroll.paymentDate = new Date();

            const updatedPayroll =
                await payroll.save();

            const populatedPayroll =
                await updatedPayroll.populate(
                    "employee"
                );

            res.json(populatedPayroll);

        } catch (error) {
            res.status(500).json({
                message:
                    "Failed to update payment status",
                error: error.message
            });
        }
    }
);


module.exports = router;