const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

const router = express.Router();

/*
    POST /api/auth/login
*/
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ message: "Authentication is not configured." });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

        if (!user || !user.isActive) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const passwordMatches = await bcrypt.compare(password, user.password);

        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // IMPORTANT: We are adding name and role here so the frontend can read it!
        const token = jwt.sign(
            { 
                userId: user._id.toString(),
                role: user.role,
                name: user.name,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.json({
            message: "Login successful.",
            token,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                employeeId: user.employeeId ? user.employeeId.toString() : null,
                permissions: user.permissions
            }
        });
    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ message: "Unable to log in." });
    }
});

/*
    POST /api/auth/register
*/
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required." });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ message: "Authentication is not configured." });
        }

        const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ message: "Email is already registered." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            role: "CUSTOMER",
            isActive: true,
            phone: "0000000000" 
        });

        await newUser.save();

        // IMPORTANT: Adding name and role here too
        const token = jwt.sign(
            { 
                userId: newUser._id.toString(),
                role: newUser.role,
                name: newUser.name,
                email: newUser.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.status(201).json({
            message: "Account created successfully.",
            token,
            user: {
                id: newUser._id.toString(),
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        console.error("=== REGISTER ERROR ===");
        console.error(error); 
        console.error("======================");
        res.status(500).json({ message: "Unable to register account. " + error.message });
    }
});

/*
    GET /api/auth/me
*/
router.get("/me", authenticateToken, async (req, res) => {
    res.json({ user: req.user });
});

module.exports = router;