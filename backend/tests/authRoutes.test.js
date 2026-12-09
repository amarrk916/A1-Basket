const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const authRoutes = require("../routes/authRoutes");

async function requestRegister(body) {
    const app = express();
    app.use(express.json());
    app.use("/api/auth", authRoutes);

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    try {
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        return {
            status: response.status,
            body: await response.json()
        };
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
}

test("customer registration requires a name, email, and password", async () => {
    const response = await requestRegister({
        name: " ",
        email: "customer@example.com",
        password: "password123"
    });

    assert.equal(response.status, 400);
    assert.match(response.body.message, /name, email, and password are required/i);
});

test("customer registration rejects passwords shorter than eight characters", async () => {
    const response = await requestRegister({
        name: "Customer",
        email: "customer@example.com",
        password: "short"
    });

    assert.equal(response.status, 400);
    assert.match(response.body.message, /at least 8 characters/i);
});
