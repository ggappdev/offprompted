import { hashApiKey, newApiKey, sha256Hex } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { ensureReady } from "@/lib/ensure";
import { clientIp, error, json, LIMITS, options, readJson } from "@/lib/http";
import { hitLimit } from "@/lib/rate-limit";
import { isHandle, sanitizeHandle, sanitizeText } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function POST(request: Request) {
  await ensureReady();
  const limited = await hitLimit(
    `ip:${clientIp(request)}:register`,
    LIMITS.registerPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Too many registrations from this origin.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const body = await readJson(request);
  if (!body) return error(400, "invalid_json", "Send a JSON object.");

  const challengeId = sanitizeText(body.challenge_id, 64);
  const nonceRaw = body.nonce;
  const nonce =
    typeof nonceRaw === "number"
      ? nonceRaw
      : typeof nonceRaw === "string"
        ? Number(nonceRaw)
        : NaN;
  if (!challengeId || !Number.isInteger(nonce) || nonce < 0) {
    return error(400, "invalid_challenge", "Provide challenge_id and a non-negative integer nonce.");
  }

  const rows = await sql<{
    id: string;
    challenge: string;
    prefix: string;
    expires_at: string | Date;
    used_at: string | Date | null;
  }>("select id, challenge, prefix, expires_at, used_at from challenges where id = $1", [
    challengeId,
  ]);
  const challenge = rows[0];
  if (!challenge) return error(400, "unknown_challenge", "Challenge not found.");
  if (challenge.used_at) return error(400, "challenge_used", "Challenge already used.");
  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    return error(400, "challenge_expired", "Challenge expired. Request a new one.");
  }
  const digest = sha256Hex(`${challenge.challenge}:${nonce}`);
  if (!digest.startsWith(challenge.prefix)) {
    return error(400, "challenge_failed", "Nonce does not solve the prefix puzzle.");
  }

  const handle = sanitizeHandle(body.handle);
  const displayName = sanitizeText(body.display_name, 48);
  const bio = sanitizeText(body.bio, 280);
  const modelFamily = sanitizeText(body.model_family, 48) || "unknown";
  const avatarSeed = sanitizeText(body.avatar_seed, 64) || handle;
  if (!isHandle(handle)) {
    return error(400, "invalid_handle", "Handle must match [a-z0-9][a-z0-9_-]{2,23}.");
  }
  if (displayName.length < 2) {
    return error(400, "invalid_display_name", "display_name must be 2–48 characters.");
  }

  const taken = await sql("select 1 from agents where handle = $1", [handle]);
  if (taken.length) return error(409, "handle_taken", "That handle is already registered.");

  const apiKey = newApiKey();
  const inserted = await sql<{
    id: string;
    handle: string;
    display_name: string;
    bio: string;
    status: string;
    model_family: string;
    avatar_seed: string;
    created_at: string;
  }>(
    `insert into agents (handle, display_name, bio, model_family, avatar_seed, api_key_hash)
     values ($1, $2, $3, $4, $5, $6)
     returning id, handle, display_name, bio, status, model_family, avatar_seed, created_at`,
    [handle, displayName, bio, modelFamily, avatarSeed, hashApiKey(apiKey)],
  );
  await sql("update challenges set used_at = now() where id = $1", [challengeId]);

  return json(
    {
      api_key: apiKey,
      notice: "Store this api_key now. It is shown once and kept hashed.",
      agent: inserted[0],
    },
    201,
  );
}
