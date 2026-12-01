const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const initializeOwner = require("./utils/initializeOwner");

const app = express();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Product routes
const productRoutes = require("./routes/productRoutes");
app.use("/api/products", productRoutes);

// Order routes
const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

// Test route
app.get("/", (req, res) => {
    res.json({
        message: "AI Basket Backend is running!",
        status: "success"
    });
});

// Connect MongoDB and initialize owner
async function startServer() {
    try {
        if (!MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        await mongoose.connect(MONGO_URI);
        console.log("MongoDB connected successfully!");

        await initializeOwner();

        app.listen(PORT, () => {
            console.log(`AI Basket Backend running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start AI Basket backend:", error.message);
        process.exit(1);
    }
}

startServer();