import test from "node:test";
import assert from "node:assert";
import { sendDiscord } from "../../src/services/discord";
import axios from "axios";

test("Discord Service - Webhook Fallback", async (t) => {
    // Mock axios.post
    // Since discord.ts imports axios dynamically for webhook fallback with `await import("axios")`,
    // it will load the global singleton or cached reference.
    const mockPost = t.mock.method(axios, "post", async (url: string, body: any) => {
        return { data: { ok: true } };
    });

    const credentials = { webhookUrl: "https://discord.com/api/webhooks/dummy_webhook" };

    await t.test("should send message via Webhook successfully", async () => {
        mockPost.mock.resetCalls();

        await sendDiscord(credentials, "Hello from Webhook!", ["http://image1.jpg"]);

        assert.strictEqual(mockPost.mock.callCount(), 1);
        const call = mockPost.mock.calls[0];
        assert.ok(call.arguments[0] === credentials.webhookUrl);
        assert.ok(call.arguments[1].content.includes("@everyone"));
        assert.ok(call.arguments[1].content.includes("Hello from Webhook!"));
        assert.ok(call.arguments[1].content.includes("http://image1.jpg"));
    });

    await t.test("should throw if botToken and targetId are missing when there is no webhook", async () => {
        await assert.rejects(async () => {
            // botToken provided, but missing targetId
            await sendDiscord({ botToken: "123" }, "Hello");
        }, /Missing botToken or targetId/);
    });
});
