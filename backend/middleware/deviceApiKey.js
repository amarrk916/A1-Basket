const crypto = require("node:crypto");

function requireDeviceApiKey(environmentVariable) {
    return (req, res, next) => {
        const expectedKey = process.env[environmentVariable];

        if (!expectedKey) {
            console.error(`${environmentVariable} is not configured`);
            return res.status(503).json({
                message: "Device access is not configured."
            });
        }

        const suppliedKey = req.get("x-device-api-key") || "";
        const expectedBuffer = Buffer.from(expectedKey);
        const suppliedBuffer = Buffer.from(suppliedKey);

        if (
            expectedBuffer.length !== suppliedBuffer.length ||
            !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)
        ) {
            return res.status(401).json({
                message: "Invalid device credentials."
            });
        }

        return next();
    };
}

module.exports = requireDeviceApiKey;
