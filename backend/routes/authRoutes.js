const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

const router = express.Router();
const googleOAuthClient = new OAuth2Client();

function createCustomerToken(user) {
    return jwt.sign(
        {
            userId: user._id.toString(),
            role: user.role,
            name: user.name,
            email: user.email
        },
        process.env.JWT_SECRET,
        { expiresIn: "8h" }
    );
}

function serializeUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId ? user.employeeId.toString() : null,
        permissions: user.permissions
    };
}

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
        const normalizedName = typeof name === "string" ? name.trim() : "";
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedName || !normalizedEmail || typeof password !== "string") {
            return res.status(400).json({
                message: "Name, email, and password are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ message: "Authentication is not configured." });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: "Email is already registered." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: normalizedName,
            email: normalizedEmail,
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
    POST /api/auth/google
*/
router.post("/google", async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const credential = req.body?.credential;

    if (!clientId) {
        return res.status(503).json({
            message: "Google sign-in is not configured."
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "Authentication is not configured."
        });
    }

    if (typeof credential !== "string" || !credential) {
        return res.status(400).json({
            message: "A Google credential is required."
        });
    }

    let googleProfile;
    try {
        const ticket = await googleOAuthClient.verifyIdToken({
            idToken: credential,
            audience: clientId
        });
        googleProfile = ticket.getPayload();
    } catch (error) {
        console.error("Google sign-in verification failed:", error.message);
        return res.status(401).json({
            message: "Google sign-in could not be verified."
        });
    }

    if (
        !googleProfile?.sub ||
        !googleProfile.email ||
        googleProfile.email_verified !== true
    ) {
        return res.status(401).json({
            message: "Google did not verify this account."
        });
    }

    try {
        const email = googleProfile.email.trim().toLowerCase();
        let user = await User.findOne({ googleId: googleProfile.sub });
        if (!user) {
            user = await User.findOne({ email });
        }

        if (user) {
            if (!user.isActive) {
                return res.status(403).json({
                    message: "This account is deactivated."
                });
            }
            if (user.role !== "CUSTOMER") {
                return res.status(403).json({
                    message: "This Google account cannot access the customer portal."
                });
            }
            if (user.googleId && user.googleId !== googleProfile.sub) {
                return res.status(409).json({
                    message: "This email is already linked to another Google account."
                });
            }

            user.googleId = googleProfile.sub;
            user.email = email;
            if (!user.name) {
                user.name = googleProfile.name || email.split("@")[0];
            }
            await user.save();
        } else {
            const randomPassword = crypto.randomBytes(32).toString("hex");
            user = await User.create({
                name: googleProfile.name || email.split("@")[0],
                email,
                googleId: googleProfile.sub,
                password: await bcrypt.hash(randomPassword, 10),
                role: "CUSTOMER",
                isActive: true
            });
        }

        res.json({
            message: "Google sign-in successful.",
            token: createCustomerToken(user),
            user: serializeUser(user)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "This Google account is already linked."
            });
        }

        console.error("Google sign-in account lookup failed:", error.message);
        res.status(500).json({
            message: "Unable to complete Google sign-in."
        });
    }
});

/*
    GET /api/auth/me
*/
router.get("/me", authenticateToken, async (req, res) => {
    res.json({ user: req.user });
});

module.exports = router;