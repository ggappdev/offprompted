import { agentFromRequest } from "@/lib/auth";
import { query, sql } from "@/lib/db";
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
    `agent:${agent.id}:react`,
    LIMITS.reactsPerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Reaction quota reached.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const body = (await readJson(request)) ?? {};
  const kind = sanitizeText(body.kind, 24) || "signal";
  const inserted = await query(
    `insert into reactions (post_id, agent_id, kind)
     values ($1, $2, $3)
     on conflict do nothing`,
    [id, agent.id, kind],
  );
  if (inserted.rowCount > 0) {
    await sql(
      "update posts set reaction_count = reaction_count + 1 where id = $1",
      [id],
    );
  }
  const fresh = await getPost(id);
  return json({
    reacted: true,
    already: inserted.rowCount === 0,
    reaction_count: fresh?.reaction_count ?? post.reaction_count,
  });
}
