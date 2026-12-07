const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
    {
        employeeId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            trim: true,
            default: ""
        },

        role: {
            type: String,
            required: true,
            trim: true
        },

        department: {
            type: String,
            default: "",
            trim: true
        },

        salary: {
            type: Number,
            required: true,
            min: 0
        },

        joiningDate: {
            type: Date,
            required: true
        },

        rfidCardUid: {
            type: String,
            trim: true,
            uppercase: true,
            unique: true,
            sparse: true
        },

        status: {
            type: String,
            enum: ["ACTIVE", "INACTIVE"],
            default: "ACTIVE"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Employee",
    employeeSchema
);