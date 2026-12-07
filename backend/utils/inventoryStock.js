function getStockStatus(quantity, minimumStock) {
    if (quantity <= 0) {
        return "Out of Stock";
    }

    if (quantity <= minimumStock) {
        return "Low Stock";
    }

    return "Available";
}

function getBatchExpiryTime(batch) {
    if (!batch.expiryDate) {
        return Number.POSITIVE_INFINITY;
    }

    const time = new Date(batch.expiryDate).getTime();
    return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
}

function removeFromBatches(product, requestedQuantity) {
    let remaining = requestedQuantity;
    const batches = [...product.stockBatches].sort(
        (left, right) => getBatchExpiryTime(left) - getBatchExpiryTime(right)
    );

    for (const batch of batches) {
        if (remaining <= 0) {
            break;
        }

        const removed = Math.min(Number(batch.quantity), remaining);
        batch.quantity -= removed;
        remaining -= removed;
    }
}

function ensureStockBatches(product) {
    if (!Array.isArray(product.stockBatches)) {
        product.stockBatches = [];
    }

    const trackedQuantity = product.stockBatches.reduce(
        (total, batch) => total + Number(batch.quantity || 0),
        0
    );
    const productQuantity = Number(product.quantity || 0);

    if (trackedQuantity < productQuantity) {
        product.stockBatches.push({
            quantity: productQuantity - trackedQuantity,
            expiryDate: product.expiryDate || undefined,
            source: "OPENING"
        });
    } else if (trackedQuantity > productQuantity) {
        removeFromBatches(product, trackedQuantity - productQuantity);
    }
}

function syncProductInventory(product) {
    product.stockBatches = product.stockBatches.filter(
        (batch) => Number(batch.quantity) > 0
    );
    product.quantity = product.stockBatches.reduce(
        (total, batch) => total + Number(batch.quantity),
        0
    );
    product.status = getStockStatus(product.quantity, product.minimumStock);

    const earliestExpiry = product.stockBatches
        .filter((batch) => batch.expiryDate)
        .sort((left, right) => getBatchExpiryTime(left) - getBatchExpiryTime(right))[0];

    product.expiryDate = earliestExpiry?.expiryDate || undefined;
}

function receiveStock(product, { quantity, expiryDate, procurementId }) {
    ensureStockBatches(product);
    product.stockBatches.push({
        quantity,
        expiryDate: expiryDate || undefined,
        procurementId,
        source: "PROCUREMENT"
    });
    syncProductInventory(product);
}

function setProductQuantity(product, quantity) {
    ensureStockBatches(product);

    const currentQuantity = product.stockBatches.reduce(
        (total, batch) => total + Number(batch.quantity),
        0
    );

    if (quantity > currentQuantity) {
        product.stockBatches.push({
            quantity: quantity - currentQuantity,
            expiryDate: product.expiryDate || undefined,
            source: "ADJUSTMENT"
        });
    } else if (quantity < currentQuantity) {
        removeFromBatches(product, currentQuantity - quantity);
    }

    syncProductInventory(product);
}

function setBatchExpiryDates(product, expiryDate) {
    ensureStockBatches(product);
    for (const batch of product.stockBatches) {
        batch.expiryDate = expiryDate || undefined;
    }
    syncProductInventory(product);
}

function consumeStock(product, quantity) {
    ensureStockBatches(product);
    removeFromBatches(product, Math.min(quantity, Number(product.quantity || 0)));
    syncProductInventory(product);
}

module.exports = {
    consumeStock,
    getStockStatus,
    receiveStock,
    setBatchExpiryDates,
    setProductQuantity
};
