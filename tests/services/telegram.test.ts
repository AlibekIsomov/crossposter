import test from "node:test";
import assert from "node:assert";
import axios from "axios";
import { sendTelegram } from "../../src/services/telegram";

test("Telegram Service", async (t) => {
    // Mock axios.post
    const mockPost = t.mock.method(axios, "post", async (url: string, body: any) => {
        return { data: { ok: true, result: { message_id: 12345 } } };
    });

    const credentials = { botToken: "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11", chatId: "-100123456789" };

    await t.test("should send text message successfully", async () => {
        mockPost.mock.resetCalls();
        
        await sendTelegram(credentials, "Hello World!");

        assert.strictEqual(mockPost.mock.callCount(), 1);
        const call = mockPost.mock.calls[0];
        assert.ok(call.arguments[0].includes("sendMessage"));
        assert.deepStrictEqual(call.arguments[1], {
            chat_id: "-100123456789",
            text: "Hello World!"
        });
    });

    await t.test("should send single photo successfully", async () => {
        mockPost.mock.resetCalls();

        await sendTelegram(credentials, "Caption text", ["http://image.jpg"], "image");

        assert.strictEqual(mockPost.mock.callCount(), 1);
        const call = mockPost.mock.calls[0];
        assert.ok(call.arguments[0].includes("sendPhoto"));
        assert.deepStrictEqual(call.arguments[1], {
            chat_id: "-100123456789",
            photo: "http://image.jpg",
            caption: "Caption text"
        });
    });

    await t.test("should use targetId over credentials.chatId", async () => {
        mockPost.mock.resetCalls();

        await sendTelegram(credentials, "Hello Target", undefined, undefined, "999888777");

        const call = mockPost.mock.calls[0];
        assert.strictEqual(call.arguments[1].chat_id, "999888777");
    });

    await t.test("should throw error with missing botToken", async () => {
        await assert.rejects(async () => {
            await sendTelegram({ chatId: "123" }, "Hello");
        }, /Missing botToken/);
    });
});
