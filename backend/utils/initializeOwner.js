const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function initializeOwner() {
    const name = process.env.OWNER_NAME;
    const email = process.env.OWNER_EMAIL;
    const password = process.env.OWNER_PASSWORD;

    if (!name || !email || !password) {
        throw new Error(
            "Owner configuration is missing from .env"
        );
    }

    if (password.length < 12) {
        throw new Error(
            "Owner password must contain at least 12 characters."
        );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingOwner = await User.findOne({
        role: "OWNER"
    });

    if (existingOwner) {
        console.log("Owner already exists. No changes made.");
        return;
    }

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        throw new Error(
            "The configured owner email already belongs to another account."
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: "OWNER",
        permissions: ["ALL"],
        isActive: true
    });

    console.log("AI Basket owner account created successfully.");
}

module.exports = initializeOwner;