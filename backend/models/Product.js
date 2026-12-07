const mongoose = require("mongoose");

const stockBatchSchema = new mongoose.Schema(
    {
        quantity: {
            type: Number,
            required: true,
            min: 0
        },

        expiryDate: {
            type: Date
        },

        procurementId: {
            type: String,
            trim: true
        },

        source: {
            type: String,
            enum: ["OPENING", "PROCUREMENT", "ADJUSTMENT"],
            default: "OPENING"
        }
    },
    {
        timestamps: true
    }
);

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

        stockBatches: {
            type: [stockBatchSchema],
            default: []
        },

        image: {
            type: String,
            default: ""
        },

        imageFit: {
            type: String,
            enum: ["cover", "contain"],
            default: "cover"
        },

        imageAttribution: {
            type: String,
            default: ""
        },

        imageSource: {
            type: String,
            default: ""
        },

        imageLicense: {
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