const test = require("node:test");
const assert = require("node:assert/strict");
const {
    consumeStock,
    receiveStock,
    setProductQuantity
} = require("../utils/inventoryStock");

test("receiving procurement stock keeps each expiry date in its own batch", () => {
    const product = {
        quantity: 10,
        minimumStock: 5,
        expiryDate: new Date("2027-01-10"),
        stockBatches: []
    };

    receiveStock(product, {
        quantity: 20,
        expiryDate: new Date("2027-03-10"),
        procurementId: "PROC-1"
    });

    assert.equal(product.quantity, 30);
    assert.equal(product.stockBatches.length, 2);
    assert.equal(product.stockBatches[0].quantity, 10);
    assert.equal(product.stockBatches[1].quantity, 20);
    assert.equal(product.expiryDate.toISOString(), "2027-01-10T00:00:00.000Z");
});

test("stock consumption uses the earliest-expiring batch first", () => {
    const product = {
        quantity: 10,
        minimumStock: 2,
        expiryDate: new Date("2027-01-10"),
        stockBatches: [
            { quantity: 4, expiryDate: new Date("2027-01-10") },
            { quantity: 6, expiryDate: new Date("2027-03-10") }
        ]
    };

    consumeStock(product, 5);

    assert.equal(product.quantity, 5);
    assert.equal(product.stockBatches.length, 1);
    assert.equal(product.stockBatches[0].quantity, 5);
    assert.equal(product.expiryDate.toISOString(), "2027-03-10T00:00:00.000Z");
});

test("manual quantity changes reconcile batches without losing existing expiry dates", () => {
    const product = {
        quantity: 4,
        minimumStock: 2,
        expiryDate: new Date("2027-01-10"),
        stockBatches: []
    };

    setProductQuantity(product, 7);

    assert.equal(product.quantity, 7);
    assert.equal(product.stockBatches.length, 2);
    assert.equal(product.stockBatches[1].quantity, 3);
    assert.equal(product.stockBatches[1].expiryDate.toISOString(), "2027-01-10T00:00:00.000Z");
});
