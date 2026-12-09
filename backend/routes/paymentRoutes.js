const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const { authenticateToken, allowRoles } = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authenticateToken, allowRoles("CUSTOMER"));

// Initialize Razorpay (Use your test keys from dashboard.razorpay.com)
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_YOUR_KEY_HERE",
    key_secret: process.env.RAZORPAY_KEY_SECRET || "YOUR_SECRET_HERE",
});

// 1. Create an Order
router.post("/create-order", async (req, res) => {
    try {
        const { amount } = req.body; // amount should be in paise (e.g., ₹500 = 50000)
        
        const options = {
            amount: Number(amount) * 100, // Razorpay expects paise
            currency: "INR",
            receipt: `receipt_${Date.now()}`,
        };

        const order = await razorpay.orders.create(options);
        res.status(200).json(order);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error creating Razorpay order" });
    }
});

// 2. Verify Payment
router.post("/verify-payment", async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        const sign = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSign = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "YOUR_SECRET_HERE")
            .update(sign.toString())
            .digest("hex");

        if (razorpay_signature === expectedSign) {
            // Payment is successful! 
            // TODO: Save the order to your database here and mark it as PAID
            res.status(200).json({ message: "Payment verified successfully" });
        } else {
            res.status(400).json({ message: "Invalid signature sent!" });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error verifying payment" });
    }
});

module.exports = router;