const test = require("node:test");
const assert = require("node:assert/strict");

const retailCatalog = require("../data/retailCatalog");

test("retail catalog contains 50 uniquely named, orderable products with valid image metadata", () => {
    assert.equal(retailCatalog.length, 50);
    assert.equal(new Set(retailCatalog.map((item) => item.name)).size, 50);

    for (const item of retailCatalog) {
        assert.ok(item.name.trim());
        assert.ok(item.category.trim());
        assert.ok(Number.isFinite(item.price) && item.price >= 0);
        assert.ok(Number.isInteger(item.quantity) && item.quantity >= 0);
        assert.ok(Number.isInteger(item.minimumStock) && item.minimumStock >= 0);
        assert.ok(
            item.image === "" ||
            /^\/product-images\/[a-z0-9-]+\.(svg|png)$/.test(item.image) ||
            /^https:\/\/images\.(pexels\.com\/photos\/\d+|openfoodfacts\.org\/images\/products\/)/.test(item.image),
            `${item.name} must use a supported photo URL or the no-photo fallback`
        );

        if (item.imageSource || item.imageLicense || item.imageAttribution) {
            assert.ok(item.imageSource);
            assert.ok(item.imageAttribution);
            assert.equal(item.imageLicense, "CC BY-SA 3.0");
            assert.equal(item.imageFit, "contain");
        }
    }

    const creditedPackshots = retailCatalog.filter((item) => item.imageSource);
    assert.equal(creditedPackshots.length, 8);
});
