import test from "node:test";
import assert from "node:assert";
import { signToken, verifyToken } from "../../src/lib/auth";

test("JWT Auth Library", async (t) => {
    await t.test("signToken should return a valid string", () => {
        const token = signToken("user-123");
        assert.strictEqual(typeof token, "string");
        assert.ok(token.length > 10);
    });

    await t.test("verifyToken should decode correct payload", () => {
        const token = signToken("user-456");
        const decoded = verifyToken(token);
        assert.strictEqual(decoded.userId, "user-456");
    });

    await t.test("verifyToken should throw for invalid token", () => {
        assert.throws(() => {
            verifyToken("invalid.token.string");
        });
    });
});
