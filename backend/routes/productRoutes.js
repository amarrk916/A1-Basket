const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const {
    authenticateToken,
    allowRoles
} = require("../middleware/authMiddleware");
const {
    getStockStatus,
    setBatchExpiryDates,
    setProductQuantity
} = require("../utils/inventoryStock");

// Import the Cloudinary upload config
const { upload } = require("../config/cloudinary");

const router = express.Router();

// ==========================================
// PUBLIC ROUTES (Anyone can view products)
// ==========================================

// GET all products
router.get("/", async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch products",
            error: error.message
        });
    }
});

// GET one product
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json(product);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch product",
            error: error.message
        });
    }
});

// ==========================================
// PROTECTED ROUTES (Only Admin/Owner can modify)
// ==========================================

// Apply protection middleware to all routes below this line
router.use(authenticateToken);
router.use(allowRoles("OWNER", "ADMIN"));

// IMAGE UPLOAD ROUTE
// Notice we use upload.single("image") middleware here
router.post("/upload", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No image provided" });
        }
        // Cloudinary returns the secure URL in req.file.path
        res.status(200).json({ imageUrl: req.file.path });
    } catch (error) {
        res.status(500).json({ message: "Image upload failed", error: error.message });
    }
});

// ADD product
router.post("/", async (req, res) => {
    try {
        const {
            name,
            category,
            price,
            quantity,
            minimumStock,
            expiryDate,
            image
        } = req.body;

        if (
            !name?.trim() ||
            !category?.trim() ||
            price === undefined ||
            quantity === undefined ||
            minimumStock === undefined
        ) {
            return res.status(400).json({
                message: "Please provide name, category, price, quantity and minimum stock."
            });
        }

        const numericPrice = Number(price);
        const numericQuantity = Number(quantity);
        const numericMinimumStock = Number(minimumStock);
        const parsedExpiryDate = expiryDate ? new Date(expiryDate) : undefined;

        if (parsedExpiryDate && !Number.isFinite(parsedExpiryDate.getTime())) {
            return res.status(400).json({
                message: "Expiry date must be a valid date."
            });
        }

        if (
            !Number.isFinite(numericPrice) ||
            !Number.isFinite(numericQuantity) ||
            !Number.isFinite(numericMinimumStock) ||
            numericPrice < 0 ||
            numericQuantity < 0 ||
            numericMinimumStock < 0
        ) {
            return res.status(400).json({
                message: "Price and stock values must be valid non-negative numbers."
            });
        }

        const product = new Product({
            productId: req.body.productId || `P${Date.now()}`,
            name: name.trim(),
            category: category.trim(),
            price: numericPrice,
            quantity: numericQuantity,
            minimumStock: numericMinimumStock,
            expiryDate: parsedExpiryDate,
            image: image || "",
            status: getStockStatus(numericQuantity, numericMinimumStock)
        });

        setProductQuantity(product, numericQuantity);
        const savedProduct = await product.save();
        res.status(201).json(savedProduct);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create product",
            error: error.message
        });
    }
});

// UPDATE product stock
router.patch("/:id/stock", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const { quantity } = req.body;
        const numericQuantity = Number(quantity);

        if (
            quantity === undefined ||
            quantity === null ||
            quantity === "" ||
            !Number.isFinite(numericQuantity) ||
            numericQuantity < 0
        ) {
            return res.status(400).json({
                message: "Please provide a valid non-negative quantity."
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        setProductQuantity(product, numericQuantity);

        const updatedProduct = await product.save();
        res.json(updatedProduct);
    } catch (error) {
        res.status(500).json({
            message: "Failed to update stock",
            error: error.message
        });
    }
});

// EDIT product details
router.patch("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const allowedFields = [
            "name",
            "category",
            "price",
            "quantity",
            "minimumStock",
            "expiryDate",
            "image"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (updates.name !== undefined) {
            updates.name = String(updates.name).trim();
            if (!updates.name) {
                return res.status(400).json({ message: "Product name cannot be empty." });
            }
        }

        if (updates.category !== undefined) {
            updates.category = String(updates.category).trim();
            if (!updates.category) {
                return res.status(400).json({ message: "Category cannot be empty." });
            }
        }

        for (const field of ["price", "quantity", "minimumStock"]) {
            if (updates[field] !== undefined) {
                updates[field] = Number(updates[field]);
                if (!Number.isFinite(updates[field]) || updates[field] < 0) {
                    return res.status(400).json({
                        message: `${field} must be a valid non-negative number.`
                    });
                }
            }
        }

        if (updates.expiryDate !== undefined) {
            if (updates.expiryDate === "" || updates.expiryDate === null) {
                updates.expiryDate = null;
            } else {
                updates.expiryDate = new Date(updates.expiryDate);
                if (!Number.isFinite(updates.expiryDate.getTime())) {
                    return res.status(400).json({
                        message: "expiryDate must be a valid date."
                    });
                }
            }
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        const quantityUpdate = updates.quantity;
        const expiryDateProvided = updates.expiryDate !== undefined;
        const expiryDateUpdate = updates.expiryDate;
        const imageChanged = updates.image !== undefined && updates.image !== product.image;
        delete updates.quantity;
        delete updates.expiryDate;

        Object.assign(product, updates);

        if (imageChanged) {
            product.imageFit = "cover";
            product.imageAttribution = "";
            product.imageSource = "";
            product.imageLicense = "";
        }

        if (expiryDateProvided) {
            setBatchExpiryDates(product, expiryDateUpdate);
        }

        if (
            quantityUpdate !== undefined ||
            expiryDateProvided ||
            updates.minimumStock !== undefined
        ) {
            setProductQuantity(
                product,
                quantityUpdate === undefined ? product.quantity : quantityUpdate
            );
        }

        const updatedProduct = await product.save();
        res.json(updatedProduct);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update product",
            error: error.message
        });
    }
});

// DELETE product
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json({ message: "Product deleted successfully" });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete product",
            error: error.message
        });
    }
});

module.exports = router;