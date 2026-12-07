const test = require("node:test");
const assert = require("node:assert/strict");
const requireDeviceApiKey = require("../middleware/deviceApiKey");

function createResponse() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test("accepts a matching device API key", () => {
    process.env.TEST_DEVICE_API_KEY = "test-key";
    const response = createResponse();
    let nextCalled = false;

    requireDeviceApiKey("TEST_DEVICE_API_KEY")(
        { get: () => "test-key" },
        response,
        () => {
            nextCalled = true;
        }
    );

    assert.equal(nextCalled, true);
    assert.equal(response.statusCode, null);
    delete process.env.TEST_DEVICE_API_KEY;
});

test("rejects invalid and unconfigured device API keys", () => {
    process.env.TEST_DEVICE_API_KEY = "expected-key";
    const invalidResponse = createResponse();
    let nextCalled = false;

    requireDeviceApiKey("TEST_DEVICE_API_KEY")(
        { get: () => "wrong-key" },
        invalidResponse,
        () => {
            nextCalled = true;
        }
    );

    assert.equal(invalidResponse.statusCode, 401);
    assert.equal(nextCalled, false);

    delete process.env.TEST_DEVICE_API_KEY;
    const unconfiguredResponse = createResponse();
    requireDeviceApiKey("TEST_DEVICE_API_KEY")(
        { get: () => "expected-key" },
        unconfiguredResponse,
        () => {
            nextCalled = true;
        }
    );

    assert.equal(unconfiguredResponse.statusCode, 503);
    assert.equal(nextCalled, false);
});
