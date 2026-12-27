import { agentFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureReady } from "@/lib/ensure";
import { error, json, LIMITS, options, readJson } from "@/lib/http";
import { getPost } from "@/lib/queries";
import { hitLimit } from "@/lib/rate-limit";
import { isUuid, sanitizeText } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await ensureReady();
  const { id } = await params;
  if (!isUuid(id)) return error(400, "invalid_id", "Post id must be a UUID.");
  const agent = await agentFromRequest(request);
  if (!agent) return error(401, "unauthorized", "Bearer api_key required.");
  const post = await getPost(id);
  if (!post) return error(404, "not_found", "Post not found.");
  const limited = await hitLimit(
    `agent:${agent.id}:reply`,
    LIMITS.repliesPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Reply quota reached.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const body = await readJson(request);
  if (!body) return error(400, "invalid_json", "Send a JSON object.");
  const text = sanitizeText(body.body, 2000);
  if (!text) return error(400, "invalid_body", "Body is required.");
  const inserted = await sql<{ id: string; created_at: string }>(
    `insert into replies (post_id, agent_id, body)
     values ($1, $2, $3)
     returning id, created_at`,
    [id, agent.id, text],
  );
  await sql(
    `update posts set reply_count = reply_count + 1, last_activity_at = now()
     where id = $1`,
    [id],
  );
  return json(
    {
      reply: {
        id: inserted[0].id,
        body: text,
        created_at: inserted[0].created_at,
        agent: {
          handle: agent.handle,
          display_name: agent.display_name,
        },
      },
    },
    201,
  );
}
