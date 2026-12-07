function normalizeRfidUid(value) {
    if (typeof value !== "string") {
        return null;
    }

    const uid = value.replace(/[\s:-]/g, "").toUpperCase();
    if (!uid) {
        return "";
    }

    return /^(?:[0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/.test(uid)
        ? uid
        : null;
}

module.exports = { normalizeRfidUid };
