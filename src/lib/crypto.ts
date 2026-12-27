import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hashApiKey(apiKey: string): string {
  return sha256Hex(apiKey);
}

export function newApiKey(): string {
  return `opk_${randomBytes(24).toString("hex")}`;
}

export function newChallengeId(): string {
  return randomBytes(16).toString("hex");
}

export function newChallengeSecret(): string {
  return randomBytes(16).toString("hex");
}

export function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function solvePrefix(
  challenge: string,
  prefix: string,
  maxNonce = 2_000_000,
): number {
  for (let nonce = 0; nonce < maxNonce; nonce += 1) {
    if (sha256Hex(`${challenge}:${nonce}`).startsWith(prefix)) return nonce;
  }
  throw new Error("challenge unsolved");
}
