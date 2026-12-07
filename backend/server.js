const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const initializeOwner = require("./utils/initializeOwner");

const app = express();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware - CORS FIXED FOR VERCEL
app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://localhost:5174",
        "https://a1-basket-admin.vercel.app",
        "https://a1-basket-customer.vercel.app"
    ],
    credentials: true
}));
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

// Procurement routes
const procurementRoutes = require("./routes/procurementRoutes");
app.use("/api/procurement", procurementRoutes);

// Vehicle routes
const vehicleRoutes = require("./routes/vehicleRoutes");
app.use("/api/vehicles", vehicleRoutes);

// Employee routes
const employeeRoutes = require("./routes/employeeRoutes");
app.use("/api/employees", employeeRoutes);

// Attendance routes
const attendanceRoutes = require("./routes/attendanceRoutes");
app.use("/api/attendance", attendanceRoutes);

// Payroll routes
const payrollRoutes = require("./routes/payrollRoutes");
app.use("/api/payroll", payrollRoutes);

// Driver routes
const driverRoutes = require("./routes/driverRoutes");
app.use("/api/drivers", driverRoutes);

// GPS routes
const gpsRoutes = require("./routes/gpsRoutes");
app.use("/api/gps", gpsRoutes);

// Customer shopping assistant
const chatRoutes = require("./routes/chatRoutes");
app.use("/api/chat", chatRoutes);

// Payment routes
const paymentRoutes = require("./routes/paymentRoutes");
app.use("/api/payment", paymentRoutes);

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