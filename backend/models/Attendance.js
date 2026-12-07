const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        checkIn: {
            type: Date
        },

        checkOut: {
            type: Date
        },

        lastRfidScanAt: {
            type: Date
        },

        status: {
            type: String,
            enum: [
                "PRESENT",
                "ABSENT",
                "HALF DAY",
                "LEAVE"
            ],
            default: "PRESENT"
        },

        workingHours: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Attendance",
    attendanceSchema
);  