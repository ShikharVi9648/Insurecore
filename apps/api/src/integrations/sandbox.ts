import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export type RetryOptions = {
  attempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  sleep?: (ms: number) => Promise<void>;
};
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  const sleep =
    options.sleep ||
    ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  let last: unknown;
  for (let attempt = 0; attempt < options.attempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      last = error;
      if (attempt + 1 < options.attempts) {
        const delay = Math.min(
          options.maxDelayMs,
          options.baseDelayMs * 2 ** attempt,
        );
        await sleep(delay);
      }
    }
  }
  throw last instanceof Error ? last : new Error("Sandbox operation failed");
}

export const paymentSandbox = {
  async charge(_amount: number, idempotencyKey: string) {
    return {
      status: "succeeded" as const,
      providerReference: `SANDBOX-${createHmac("sha256", "local-payment-sandbox").update(idempotencyKey).digest("hex").slice(0, 16).toUpperCase()}`,
    };
  },
};
export const identityVerificationSandbox = {
  async verify(syntheticSubject: string) {
    return {
      verified: syntheticSubject.startsWith("SYN-"),
      provider: "identity-mock-v1" as const,
      checkedAt: new Date().toISOString(),
    };
  },
};
export const notificationSandbox = {
  async send(eventId: string, message: string) {
    return {
      accepted: true,
      deliveryId: `MAIL-SANDBOX-${eventId}-${Buffer.from(message).length}`,
    };
  },
};
export function signWebhook(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}
export function verifyWebhook(
  body: string,
  provided: string,
  secret: string,
): boolean {
  const expected = signWebhook(body, secret);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(provided, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
export function storageKey(): string {
  return randomUUID();
}
