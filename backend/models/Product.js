const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        productId: {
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

        category: {
            type: String,
            required: true,
            trim: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        quantity: {
            type: Number,
            required: true,
            min: 0
        },

        minimumStock: {
            type: Number,
            required: true,
            min: 0
        },

        expiryDate: {
            type: Date
        },

        image: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["Available", "Low Stock", "Out of Stock"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Product", productSchema);