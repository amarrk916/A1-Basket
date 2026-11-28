const express = require("express");
const Employee = require("../models/Employee");

const {
    authenticateToken,
    allowRoles
} = require("../middleware/authMiddleware");

const router = express.Router();

// All employee management endpoints require authentication.
// Only the OWNER and ADMIN roles can manage employee records.
router.use(authenticateToken);
router.use(allowRoles("OWNER", "ADMIN"));

/* GET ALL EMPLOYEES */
router.get("/", async (req, res) => {
    try {
        const employees = await Employee.find()
            .sort({ createdAt: -1 });

        res.json(employees);
    } catch (error) {
        console.error("Fetch employees error:", error.message);

        res.status(500).json({
            message: "Failed to fetch employees"
        });
    }
});

/* CREATE EMPLOYEE */
router.post("/", async (req, res) => {
    try {
        const {
            name,
            phone,
            email,
            role,
            department,
            salary,
            joiningDate
        } = req.body;

        if (
            !name?.trim() ||
            !phone?.trim() ||
            !role?.trim() ||
            salary === undefined ||
            salary === null ||
            !joiningDate
        ) {
            return res.status(400).json({
                message:
                    "Name, phone, role, salary and joining date are required."
            });
        }

        const numericSalary = Number(salary);

        if (
            !Number.isFinite(numericSalary) ||
            numericSalary < 0
        ) {
            return res.status(400).json({
                message: "Salary must be a valid non-negative number."
            });
        }

        const employee = new Employee({
            employeeId: `EMP${Date.now()}`,
            name: name.trim(),
            phone: phone.trim(),
            email: typeof email === "string" ? email.trim() : "",
            role: role.trim(),
            department:
                typeof department === "string"
                    ? department.trim()
                    : "",
            salary: numericSalary,
            joiningDate,
            status: "ACTIVE"
        });

        const savedEmployee = await employee.save();

        res.status(201).json(savedEmployee);
    } catch (error) {
        console.error("Create employee error:", error.message);

        res.status(400).json({
            message: "Failed to create employee. Check the submitted details."
        });
    }
});

/* UPDATE EMPLOYEE */
router.patch("/:id", async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "phone",
            "email",
            "role",
            "department",
            "salary",
            "joiningDate"
        ];

        const submittedFields = Object.keys(req.body);

        if (
            submittedFields.length === 0 ||
            submittedFields.some(
                (field) => !allowedFields.includes(field)
            )
        ) {
            return res.status(400).json({
                message: "Invalid or empty employee update."
            });
        }

        if (
            req.body.name !== undefined &&
            (typeof req.body.name !== "string" ||
                !req.body.name.trim())
        ) {
            return res.status(400).json({
                message: "Employee name cannot be empty."
            });
        }

        if (
            req.body.phone !== undefined &&
            (typeof req.body.phone !== "string" ||
                !req.body.phone.trim())
        ) {
            return res.status(400).json({
                message: "Employee phone cannot be empty."
            });
        }

        if (req.body.salary !== undefined) {
            const salary = Number(req.body.salary);

            if (!Number.isFinite(salary) || salary < 0) {
                return res.status(400).json({
                    message: "Salary must be a valid non-negative number."
                });
            }

            req.body.salary = salary;
        }

        const updates = { ...req.body };

        for (const field of [
            "name",
            "phone",
            "email",
            "role",
            "department"
        ]) {
            if (typeof updates[field] === "string") {
                updates[field] = updates[field].trim();
            }
        }

        const updatedEmployee = await Employee.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEmployee) {
            return res.status(404).json({
                message: "Employee not found."
            });
        }

        res.json(updatedEmployee);
    } catch (error) {
        console.error("Update employee error:", error.message);

        res.status(400).json({
            message: "Failed to update employee. Check the submitted details."
        });
    }
});

/* ACTIVATE / DEACTIVATE EMPLOYEE */
router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["ACTIVE", "INACTIVE"].includes(status)) {
            return res.status(400).json({
                message: "Status must be ACTIVE or INACTIVE."
            });
        }

        const updatedEmployee = await Employee.findByIdAndUpdate(
            req.params.id,
            { $set: { status } },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEmployee) {
            return res.status(404).json({
                message: "Employee not found."
            });
        }

        res.json(updatedEmployee);
    } catch (error) {
        console.error("Employee status update error:", error.message);

        res.status(400).json({
            message: "Failed to update employee status."
        });
    }
});

module.exports = router;