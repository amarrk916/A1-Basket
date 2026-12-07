const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeRfidUid } = require("../utils/rfid");

test("normalizes RFID UIDs from MFRC522 byte formats", () => {
    assert.equal(normalizeRfidUid("04:a1:b2:c3"), "04A1B2C3");
    assert.equal(normalizeRfidUid("04 A1 B2 C3 D4 E5 F6"), "04A1B2C3D4E5F6");
    assert.equal(normalizeRfidUid("04-A1-B2-C3-D4-E5-F6-01-02-03"), "04A1B2C3D4E5F6010203");
});

test("rejects malformed or unsupported RFID UIDs", () => {
    assert.equal(normalizeRfidUid(""), "");
    assert.equal(normalizeRfidUid("1234"), null);
    assert.equal(normalizeRfidUid("GG-A1-B2-C3"), null);
    assert.equal(normalizeRfidUid(null), null);
});
