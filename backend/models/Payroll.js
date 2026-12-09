const mongoose = require("mongoose");

const payrollSchema = new mongoose.Schema(
    {
        payrollId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        month: {
            type: String,
            required: true,
            trim: true
        },

        basicSalary: {
            type: Number,
            required: true,
            min: 0
        },

        allowance: {
            type: Number,
            default: 0,
            min: 0
        },

        deduction: {
            type: Number,
            default: 0,
            min: 0
        },

        workedHours: {
            type: Number,
            default: 0,
            min: 0
        },

        expectedHours: {
            type: Number,
            default: 240,
            min: 0
        },

        exemptHours: {
            type: Number,
            default: 16,
            min: 0
        },

        deductionHours: {
            type: Number,
            default: 0,
            min: 0
        },

        overtimeHours: {
            type: Number,
            default: 0,
            min: 0
        },

        hourlyRate: {
            type: Number,
            default: 0,
            min: 0
        },

        netSalary: {
            type: Number,
            required: true,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: ["PENDING", "PAID"],
            default: "PENDING"
        },

        paymentDate: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Payroll",
    payrollSchema
);