const test = require("node:test");
const assert = require("node:assert/strict");

const retailCatalog = require("../data/retailCatalog");

test("retail catalog contains 50 uniquely named, orderable products with Pexels photos", () => {
    assert.equal(retailCatalog.length, 50);
    assert.equal(new Set(retailCatalog.map((item) => item.name)).size, 50);

    for (const item of retailCatalog) {
        assert.ok(item.name.trim());
        assert.ok(item.category.trim());
        assert.ok(Number.isFinite(item.price) && item.price >= 0);
        assert.ok(Number.isInteger(item.quantity) && item.quantity >= 0);
        assert.ok(Number.isInteger(item.minimumStock) && item.minimumStock >= 0);
        assert.match(item.image, /^https:\/\/images\.pexels\.com\/photos\/\d+\//);
    }
});
