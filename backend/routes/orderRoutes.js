const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product"); // <-- Added this
const {
    authenticateToken,
    allowRoles
} = require("../middleware/authMiddleware");

const router = express.Router();

// ======================================
// CREATE ORDER (Public - No Auth Required)
// ======================================
router.post("/", async (req, res) => {
    try {
        const {
            customer,
            items,
            totalAmount,
            paymentStatus,
            paymentMethod,
            address,          // From frontend
            deliveryAddress   // Just in case
        } = req.body;

        // Use whichever address is provided
        const finalAddress = deliveryAddress || address;

        // Basic validation
        if (!items || items.length === 0 || totalAmount === undefined || !finalAddress) {
            return res.status(400).json({
                message: "Items, total amount and delivery address are required"
            });
        }

        const order = new Order({
            orderId: `ORD${Date.now()}`,
            customer: customer || "Guest Customer",
            items,
            totalAmount,
            paymentStatus: paymentStatus || "PENDING",
            paymentMethod: paymentMethod || "RAZORPAY",
            deliveryAddress: finalAddress,
            status: "PLACED"
        });

        const savedOrder = await order.save();

        // ======================================
        // DEDUCT INVENTORY STOCK
        // ======================================
        for (const item of items) {
            const product = await Product.findById(item.productId);
            if (product) {
                // Ensure stock doesn't go below zero
                product.quantity = Math.max(0, product.quantity - item.quantity);
                
                // Update the status based on the new quantity
                if (product.quantity === 0) {
                    product.status = "Out of Stock";
                } else if (product.quantity <= product.minimumStock) {
                    product.status = "Low Stock";
                } else {
                    product.status = "Available";
                }

                await product.save();
            }
        }

        const populatedOrder = await savedOrder.populate("items.productId");
        res.status(201).json(populatedOrder);

    } catch (error) {
        console.error("Order Creation Error:", error);
        res.status(400).json({
            message: "Failed to create order",
            error: error.message
        });
    }
});

// ======================================
// GET ALL ORDERS (Protected)
// ======================================
router.get("/", authenticateToken, allowRoles("OWNER", "ADMIN", "CUSTOMER"), async (req, res) => {
    try {
        let query = {};

        // If the logged-in user is a customer, only fetch their orders
        if (req.user.role === "CUSTOMER") {
            query = { customer: req.user.name || req.user.email }; 
        }

        const orders = await Order.find(query)
            .populate("items.productId")
            .populate("vehicle")
            .sort({ createdAt: -1 });

        res.json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch orders",
            error: error.message
        });
    }
});

// ======================================
// UPDATE ORDER STATUS (Admin Only)
// ======================================
router.patch("/:id/status", authenticateToken, allowRoles("OWNER", "ADMIN"), async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "PLACED",
            "PACKED",
            "OUT FOR DELIVERY",
            "DELIVERED"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        order.status = status;

        if (status === "DELIVERED") {
            order.deliveredDate = new Date();
        }

        const updatedOrder = await order.save();

        const populatedOrder = await updatedOrder.populate([
            { path: "items.productId" },
            { path: "vehicle" }
        ]);

        res.json(populatedOrder);

    } catch (error) {
        res.status(500).json({
            message: "Failed to update order status",
            error: error.message
        });
    }
});

module.exports = router;