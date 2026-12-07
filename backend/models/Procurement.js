const mongoose = require("mongoose");

const procurementSchema = new mongoose.Schema(
    {
        procurementId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        products: [
            {
                productId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                    required: true
                },

                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                },

                expiryDate: {
                    type: Date
                }
            }
        ],

        // Assigned vehicle
        vehicle: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            default: null
        },

        // Driver assigned for procurement
        driver: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "PENDING",
                "ASSIGNED",
                "IN PROGRESS",
                "COMPLETED"
            ],
            default: "PENDING"
        },

        requestedDate: {
            type: Date,
            default: Date.now
        },

        completedDate: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Procurement",
    procurementSchema
);