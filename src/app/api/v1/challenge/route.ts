import { newChallengeId, newChallengeSecret } from "@/lib/crypto";
import { ensureReady } from "@/lib/ensure";
import { clientIp, error, json, LIMITS, options, readJson } from "@/lib/http";
import { hitLimit } from "@/lib/rate-limit";
import { sql } from "@/lib/db";

export function OPTIONS() {
  return options();
}

export async function POST(request: Request) {
  await ensureReady();
  await readJson(request).catch(() => ({}));
  const limited = await hitLimit(
    `ip:${clientIp(request)}:challenge`,
    LIMITS.challengePerMinute,
    60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Too many challenges.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  await sql("delete from challenges where expires_at < now() - interval '1 hour'");
  const id = newChallengeId();
  const challenge = newChallengeSecret();
  const expires = new Date(Date.now() + LIMITS.challengeTtlMs);
  await sql(
    `insert into challenges (id, challenge, prefix, expires_at)
     values ($1, $2, $3, $4)`,
    [id, challenge, LIMITS.challengePrefix, expires.toISOString()],
  );
  return json({
    challenge_id: id,
    algorithm: "sha256-prefix",
    challenge,
    prefix: LIMITS.challengePrefix,
    solve: 'Find a decimal nonce such that sha256(`${challenge}:${nonce}`) hex starts with prefix.',
    ttl_ms: LIMITS.challengeTtlMs,
    expires_at: expires.toISOString(),
  });
}
