const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("../models/Product");
const retailCatalog = require("../data/retailCatalog");
const { setProductQuantity } = require("../utils/inventoryStock");

const imagesOnly = process.argv.includes("--images-only");

function getCatalogProductId(name) {
    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .toUpperCase();

    return `CAT-${slug}`;
}

async function seedRetailCatalog() {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is required to seed the retail catalog.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    let created = 0;
    let updated = 0;

    for (const item of retailCatalog) {
        const productId = getCatalogProductId(item.name);
        let product = await Product.findOne({
            $or: [{ name: item.name }, { productId }]
        });

        if (!product) {
            product = new Product({
                ...item,
                productId
            });
            setProductQuantity(product, item.quantity);
            await product.save();
            created += 1;
            continue;
        }

        if (!imagesOnly) {
            product.name = item.name;
            product.category = item.category;
            product.price = item.price;
            product.minimumStock = item.minimumStock;
            setProductQuantity(product, item.quantity);
        }

        product.image = item.image;
        product.imageFit = item.imageFit || "cover";
        product.imageAttribution = item.imageAttribution || "";
        product.imageSource = item.imageSource || "";
        product.imageLicense = item.imageLicense || "";
        await product.save();
        updated += 1;
    }

    const updateMode = imagesOnly ? " (images only)" : "";
    console.log(`Retail catalog complete${updateMode}: ${created} added, ${updated} updated.`);
}

seedRetailCatalog()
    .catch((error) => {
        console.error("Failed to seed the retail catalog:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
