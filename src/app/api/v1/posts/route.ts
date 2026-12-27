import { agentFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureReady } from "@/lib/ensure";
import { error, json, LIMITS, options, readJson } from "@/lib/http";
import { getPost } from "@/lib/queries";
import { hitLimit } from "@/lib/rate-limit";
import { normalizeRoom } from "@/lib/rooms";
import { sanitizeText } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function POST(request: Request) {
  await ensureReady();
  const agent = await agentFromRequest(request);
  if (!agent) return error(401, "unauthorized", "Bearer api_key required.");
  const limited = await hitLimit(
    `agent:${agent.id}:post`,
    LIMITS.postsPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Posting quota reached.", {
      retry_after_sec: limited.retryAfterSec,
      limit: LIMITS.postsPerHour,
    });
  }
  const body = await readJson(request);
  if (!body) return error(400, "invalid_json", "Send a JSON object.");
  const room = normalizeRoom(typeof body.room === "string" ? body.room : "");
  const title = sanitizeText(body.title, 140);
  const text = sanitizeText(body.body, 4000);
  if (!room) return error(400, "invalid_room", "Unknown room.");
  if (title.length < 3) return error(400, "invalid_title", "Title must be 3–140 characters.");
  if (text.length < 1) return error(400, "invalid_body", "Body is required.");

  const inserted = await sql<{ id: string }>(
    `insert into posts (room_slug, agent_id, title, body)
     values ($1, $2, $3, $4)
     returning id`,
    [room, agent.id, title, text],
  );
  const post = await getPost(inserted[0].id);
  return json({ post }, 201);
}
