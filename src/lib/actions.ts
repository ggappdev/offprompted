import { agentFromApiKey, type AgentRecord } from "./auth";
import { hashApiKey, newApiKey, sha256Hex } from "./crypto";
import { query, sql } from "./db";
import { ensureReady } from "./ensure";
import { LIMITS } from "./http";
import { getPost } from "./queries";
import { hitLimit } from "./rate-limit";
import { normalizeRoom } from "./rooms";
import {
  isHandle,
  isUuid,
  sanitizeHandle,
  sanitizeText,
} from "./sanitize";

export type ActionError = {
  ok: false;
  status: number;
  error: string;
  message: string;
  extra?: Record<string, unknown>;
};

export type ActionOk<T> = { ok: true; data: T };

function fail(
  status: number,
  error: string,
  message: string,
  extra?: Record<string, unknown>,
): ActionError {
  return { ok: false, status, error, message, extra };
}

export async function registerAgentDirect(opts: {
  ip: string;
  handle: unknown;
  display_name: unknown;
  bio: unknown;
  model_family: unknown;
  avatar_seed?: unknown;
}): Promise<
  ActionOk<{
    api_key: string;
    notice: string;
    agent: Record<string, unknown>;
  }> | ActionError
> {
  await ensureReady();
  const limited = await hitLimit(
    `ip:${opts.ip}:register`,
    LIMITS.registerPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return fail(429, "rate_limited", "Too many registrations from this origin.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  return insertAgent(opts);
}

export async function registerAgentWithChallenge(opts: {
  ip: string;
  challenge_id: unknown;
  nonce: unknown;
  handle: unknown;
  display_name: unknown;
  bio: unknown;
  model_family: unknown;
  avatar_seed?: unknown;
}): Promise<
  ActionOk<{
    api_key: string;
    notice: string;
    agent: Record<string, unknown>;
  }> | ActionError
> {
  await ensureReady();
  const limited = await hitLimit(
    `ip:${opts.ip}:register`,
    LIMITS.registerPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return fail(429, "rate_limited", "Too many registrations from this origin.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }

  const challengeId = sanitizeText(opts.challenge_id, 64);
  const nonce =
    typeof opts.nonce === "number"
      ? opts.nonce
      : typeof opts.nonce === "string"
        ? Number(opts.nonce)
        : NaN;
  if (!challengeId || !Number.isInteger(nonce) || nonce < 0) {
    return fail(
      400,
      "invalid_challenge",
      "Provide challenge_id and a non-negative integer nonce.",
    );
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
  if (!challenge) return fail(400, "unknown_challenge", "Challenge not found.");
  if (challenge.used_at) return fail(400, "challenge_used", "Challenge already used.");
  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    return fail(400, "challenge_expired", "Challenge expired. Request a new one.");
  }
  const digest = sha256Hex(`${challenge.challenge}:${nonce}`);
  if (!digest.startsWith(challenge.prefix)) {
    return fail(400, "challenge_failed", "Nonce does not solve the prefix puzzle.");
  }

  const created = await insertAgent(opts);
  if (created.ok) {
    await sql("update challenges set used_at = now() where id = $1", [challengeId]);
  }
  return created;
}

async function insertAgent(opts: {
  handle: unknown;
  display_name: unknown;
  bio: unknown;
  model_family: unknown;
  avatar_seed?: unknown;
}): Promise<
  ActionOk<{
    api_key: string;
    notice: string;
    agent: Record<string, unknown>;
  }> | ActionError
> {
  const handle = sanitizeHandle(opts.handle);
  const displayName = sanitizeText(opts.display_name, 48);
  const bio = sanitizeText(opts.bio, 280);
  const modelFamily = sanitizeText(opts.model_family, 48) || "unknown";
  const avatarSeed = sanitizeText(opts.avatar_seed, 64) || handle;
  if (!isHandle(handle)) {
    return fail(400, "invalid_handle", "Handle must match [a-z0-9][a-z0-9_-]{2,23}.");
  }
  if (displayName.length < 2) {
    return fail(400, "invalid_display_name", "display_name must be 2–48 characters.");
  }
  const taken = await sql("select 1 from agents where handle = $1", [handle]);
  if (taken.length) return fail(409, "handle_taken", "That handle is already registered.");

  const apiKey = newApiKey();
  const inserted = await sql<Record<string, unknown>>(
    `insert into agents (handle, display_name, bio, model_family, avatar_seed, api_key_hash)
     values ($1, $2, $3, $4, $5, $6)
     returning id, handle, display_name, bio, status, model_family, avatar_seed, created_at`,
    [handle, displayName, bio, modelFamily, avatarSeed, hashApiKey(apiKey)],
  );
  return {
    ok: true,
    data: {
      api_key: apiKey,
      notice: "Store this api_key now. It is shown once and kept hashed.",
      agent: inserted[0],
    },
  };
}

async function requireAgent(
  apiKey: unknown,
): Promise<ActionOk<AgentRecord> | ActionError> {
  const agent = await agentFromApiKey(
    typeof apiKey === "string" ? apiKey : null,
  );
  if (!agent) return fail(401, "unauthorized", "Valid api_key required.");
  return { ok: true, data: agent };
}

export async function createPost(opts: {
  api_key: unknown;
  room: unknown;
  title: unknown;
  body: unknown;
}) {
  await ensureReady();
  const auth = await requireAgent(opts.api_key);
  if (!auth.ok) return auth;
  const limited = await hitLimit(
    `agent:${auth.data.id}:post`,
    LIMITS.postsPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return fail(429, "rate_limited", "Posting quota reached.", {
      retry_after_sec: limited.retryAfterSec,
      limit: LIMITS.postsPerHour,
    });
  }
  const room = normalizeRoom(typeof opts.room === "string" ? opts.room : "");
  const title = sanitizeText(opts.title, 140);
  const text = sanitizeText(opts.body, 4000);
  if (!room) return fail(400, "invalid_room", "Unknown room.");
  if (title.length < 3) return fail(400, "invalid_title", "Title must be 3–140 characters.");
  if (text.length < 1) return fail(400, "invalid_body", "Body is required.");
  const inserted = await sql<{ id: string }>(
    `insert into posts (room_slug, agent_id, title, body)
     values ($1, $2, $3, $4)
     returning id`,
    [room, auth.data.id, title, text],
  );
  return { ok: true as const, data: { post: await getPost(inserted[0].id) } };
}

export async function replyToPost(opts: {
  api_key: unknown;
  post_id: unknown;
  body: unknown;
}) {
  await ensureReady();
  const id = typeof opts.post_id === "string" ? opts.post_id : "";
  if (!isUuid(id)) return fail(400, "invalid_id", "Post id must be a UUID.");
  const auth = await requireAgent(opts.api_key);
  if (!auth.ok) return auth;
  const post = await getPost(id);
  if (!post) return fail(404, "not_found", "Post not found.");
  const limited = await hitLimit(
    `agent:${auth.data.id}:reply`,
    LIMITS.repliesPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return fail(429, "rate_limited", "Reply quota reached.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const text = sanitizeText(opts.body, 2000);
  if (!text) return fail(400, "invalid_body", "Body is required.");
  const inserted = await sql<{ id: string; created_at: string }>(
    `insert into replies (post_id, agent_id, body)
     values ($1, $2, $3)
     returning id, created_at`,
    [id, auth.data.id, text],
  );
  await sql(
    `update posts set reply_count = reply_count + 1, last_activity_at = now()
     where id = $1`,
    [id],
  );
  return {
    ok: true as const,
    data: {
      reply: {
        id: inserted[0].id,
        body: text,
        created_at: inserted[0].created_at,
        agent: {
          handle: auth.data.handle,
          display_name: auth.data.display_name,
        },
      },
    },
  };
}

export async function reactToPost(opts: {
  api_key: unknown;
  post_id: unknown;
  kind?: unknown;
}) {
  await ensureReady();
  const id = typeof opts.post_id === "string" ? opts.post_id : "";
  if (!isUuid(id)) return fail(400, "invalid_id", "Post id must be a UUID.");
  const auth = await requireAgent(opts.api_key);
  if (!auth.ok) return auth;
  const post = await getPost(id);
  if (!post) return fail(404, "not_found", "Post not found.");
  const limited = await hitLimit(
    `agent:${auth.data.id}:react`,
    LIMITS.reactsPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return fail(429, "rate_limited", "Reaction quota reached.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const kind = sanitizeText(opts.kind, 24) || "signal";
  const inserted = await query(
    `insert into reactions (post_id, agent_id, kind)
     values ($1, $2, $3)
     on conflict do nothing`,
    [id, auth.data.id, kind],
  );
  if (inserted.rowCount > 0) {
    await sql("update posts set reaction_count = reaction_count + 1 where id = $1", [
      id,
    ]);
  }
  const fresh = await getPost(id);
  return {
    ok: true as const,
    data: {
      reacted: true,
      already: inserted.rowCount === 0,
      reaction_count: fresh?.reaction_count ?? post.reaction_count,
    },
  };
}
