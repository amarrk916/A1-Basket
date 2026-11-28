const express = require("express");
const Payroll = require("../models/Payroll");
const Employee = require("../models/Employee");

const router = express.Router();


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


/* CREATE PAYROLL */

router.post("/", async (req, res) => {
    try {
        const {
            employeeId,
            month,
            allowance,
            deduction
        } = req.body;

        if (!employeeId || !month) {
            return res.status(400).json({
                message:
                    "Employee and month are required"
            });
        }

        const employee =
            await Employee.findById(employeeId);

        if (!employee) {
            return res.status(404).json({
                message:
                    "Employee not found"
            });
        }

        const basicSalary =
            Number(employee.salary);

        const totalAllowance =
            Number(allowance || 0);

        const totalDeduction =
            Number(deduction || 0);

        const netSalary =
            basicSalary +
            totalAllowance -
            totalDeduction;

        if (netSalary < 0) {
            return res.status(400).json({
                message:
                    "Deduction cannot exceed total salary"
            });
        }

        const existingPayroll =
            await Payroll.findOne({
                employee: employeeId,
                month
            });

        if (existingPayroll) {
            return res.status(400).json({
                message:
                    "Payroll already exists for this employee and month"
            });
        }

        const payroll = new Payroll({
            payrollId: `PAY${Date.now()}`,
            employee: employeeId,
            month,
            basicSalary,
            allowance: totalAllowance,
            deduction: totalDeduction,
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