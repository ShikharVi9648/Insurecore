import test from "node:test";
import assert from "node:assert/strict";
import {
  identityVerificationSandbox,
  paymentSandbox,
  signWebhook,
  verifyWebhook,
  withRetry,
} from "./sandbox";
test("payment sandbox is deterministic for idempotency key", async () => {
  assert.deepEqual(
    await paymentSandbox.charge(20, "same-key"),
    await paymentSandbox.charge(20, "same-key"),
  );
});
test("webhook signature validates exact payload only", () => {
  const body = '{"event":"claim.approved"}';
  const sig = signWebhook(body, "test-secret");
  assert.equal(verifyWebhook(body, sig, "test-secret"), true);
  assert.equal(verifyWebhook(body + " ", "test-secret", "test-secret"), false);
});
test("sandbox identity mock accepts synthetic fixture subjects only", async () => {
  assert.equal(
    (await identityVerificationSandbox.verify("SYN-123")).verified,
    true,
  );
  assert.equal(
    (await identityVerificationSandbox.verify("REAL-123")).verified,
    false,
  );
});
test("retry wrapper retries transient failures with bounded backoff", async () => {
  let count = 0;
  const delays: number[] = [];
  const result = await withRetry(
    async () => {
      count++;
      if (count < 3) throw new Error("transient");
      return "ok";
    },
    {
      attempts: 3,
      baseDelayMs: 5,
      maxDelayMs: 8,
      sleep: async (ms) => {
        delays.push(ms);
      },
    },
  );
  assert.equal(result, "ok");
  assert.equal(count, 3);
  assert.deepEqual(delays, [5, 8]);
});
