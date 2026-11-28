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