const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { authenticateToken, allowRoles } = require("../middleware/authMiddleware");
const { consumeStock } = require("../utils/inventoryStock");

const router = express.Router();

// CREATE ORDER
router.post(
    "/",
    authenticateToken,
    allowRoles("OWNER", "ADMIN", "CUSTOMER"),
    async (req, res) => {
    try {
        const { customer, items, totalAmount, paymentStatus, paymentMethod, address, deliveryAddress } = req.body;
        const finalAddress = deliveryAddress || address;

        if (!items || items.length === 0 || totalAmount === undefined || !finalAddress) {
            return res.status(400).json({ message: "Items, total amount and delivery address are required" });
        }

        const order = new Order({
            orderId: `ORD${Date.now()}`,
            customer: req.user.role === "CUSTOMER"
                ? req.user.name
                : customer || req.user.name,
            customerUser: req.user.role === "CUSTOMER"
                ? req.user.id
                : null,
            items,
            totalAmount,
            paymentStatus: paymentStatus || "PENDING",
            paymentMethod: paymentMethod || "RAZORPAY",
            deliveryAddress: finalAddress,
            status: "PLACED"
        });

        const savedOrder = await order.save();

        for (const item of items) {
            const product = await Product.findById(item.productId);
            if (product) {
                consumeStock(product, item.quantity);
                await product.save();
            }
        }

        const populatedOrder = await savedOrder.populate("items.productId");
        res.status(201).json(populatedOrder);
    } catch (error) {
        res.status(400).json({ message: "Failed to create order", error: error.message });
    }
    }
);

// GET ORDERS
router.get("/", authenticateToken, allowRoles("OWNER", "ADMIN", "CUSTOMER"), async (req, res) => {
    try {
        const filter = req.user.role === "CUSTOMER"
            ? { customerUser: req.user.id }
            : {};
        const orders = await Order.find(filter)
            .populate("items.productId")
            .populate("vehicle")
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch orders", error: error.message });
    }
});

// UPDATE STATUS
router.patch("/:id/status", authenticateToken, allowRoles("OWNER", "ADMIN"), async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ["PLACED", "PACKED", "OUT FOR DELIVERY", "DELIVERED"];
        if (!allowedStatuses.includes(status)) return res.status(400).json({ message: "Invalid order status" });

        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: "Order not found" });

        order.status = status;
        if (status === "DELIVERED") order.deliveredDate = new Date();

        const updatedOrder = await order.save();
        const populatedOrder = await updatedOrder.populate([{ path: "items.productId" }, { path: "vehicle" }]);
        res.json(populatedOrder);
    } catch (error) {
        res.status(500).json({ message: "Failed to update order status", error: error.message });
    }
});

module.exports = router;