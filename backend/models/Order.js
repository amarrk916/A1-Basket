const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        customer: {
            type: String,
            required: true,
            trim: true
        },

        customerUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        items: [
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

                price: {
                    type: Number,
                    required: true,
                    min: 0
                }
            }
        ],

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: [
                "PENDING",
                "PAID",
                "FAILED"
            ],
            default: "PENDING"
        },

        paymentMethod: {
            type: String,
            enum: [
                "RAZORPAY",
                "COD"
            ],
            default: "RAZORPAY"
        },

        status: {
            type: String,
            enum: [
                "PLACED",
                "PACKED",
                "OUT FOR DELIVERY",
                "DELIVERED"
            ],
            default: "PLACED"
        },

        deliveryAddress: {
            type: String,
            required: true,
            trim: true
        },

        vehicle: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            default: null
        },

        driver: {
            type: String,
            default: ""
        },

        orderDate: {
            type: Date,
            default: Date.now
        },

        deliveredDate: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Order",
    orderSchema
);