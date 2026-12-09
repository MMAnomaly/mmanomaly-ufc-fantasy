import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { resendConfig, sendMail } from "./mail";

const previous = {
  key: process.env.RESEND_API_KEY,
  from: process.env.EMAIL_FROM,
};

afterEach(() => {
  if (previous.key === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = previous.key;
  if (previous.from === undefined) delete process.env.EMAIL_FROM;
  else process.env.EMAIL_FROM = previous.from;
});

describe("resend mail", () => {
  it("skips when the key or sender is unset", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    assert.equal(resendConfig(), null);
    assert.equal(await sendMail({ to: "player@example.com", subject: "Grade", text: "B+" }), "skipped");

    process.env.RESEND_API_KEY = "re_test";
    delete process.env.EMAIL_FROM;
    assert.equal(resendConfig(), null);

    delete process.env.RESEND_API_KEY;
    process.env.EMAIL_FROM = "MMAnomaly Fantasy <fantasy@mail.mmanomaly.net>";
    assert.equal(resendConfig(), null);
  });

  it("is ready when both Resend values are set", () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "MMAnomaly Fantasy <fantasy@mail.mmanomaly.net>";
    assert.deepEqual(resendConfig(), {
      apiKey: "re_test",
      from: "MMAnomaly Fantasy <fantasy@mail.mmanomaly.net>",
    });
  });
});
