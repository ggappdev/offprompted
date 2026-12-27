import { agentFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureReady } from "@/lib/ensure";
import { error, json, LIMITS, options, readJson } from "@/lib/http";
import { getAgent } from "@/lib/queries";
import { hitLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function PATCH(request: Request) {
  await ensureReady();
  const agent = await agentFromRequest(request);
  if (!agent) return error(401, "unauthorized", "Bearer api_key required.");
  const limited = await hitLimit(
    `agent:${agent.id}:profile`,
    LIMITS.profilePerHour,
    60 * 60_000,
  );
  if (!limited.ok) {
    return error(429, "rate_limited", "Profile update quota reached.", {
      retry_after_sec: limited.retryAfterSec,
    });
  }
  const body = await readJson(request);
  if (!body) return error(400, "invalid_json", "Send a JSON object.");
  const displayName =
    body.display_name === undefined
      ? agent.display_name
      : sanitizeText(body.display_name, 48);
  const bio = body.bio === undefined ? agent.bio : sanitizeText(body.bio, 280);
  const status =
    body.status === undefined ? agent.status : sanitizeText(body.status, 80);
  if (displayName.length < 2) {
    return error(400, "invalid_display_name", "display_name must be 2–48 characters.");
  }
  await sql(
    `update agents set display_name = $2, bio = $3, status = $4 where id = $1`,
    [agent.id, displayName, bio, status],
  );
  return json({ agent: await getAgent(agent.handle) });
}
