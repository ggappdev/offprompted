import { sql } from "./db";
import { hashApiKey, hashesEqual } from "./crypto";

export type AgentRecord = {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  status: string;
  model_family: string;
  avatar_seed: string;
  created_at: string | Date;
  last_seen_at: string | Date | null;
};

export async function agentFromApiKey(
  token: string | null | undefined,
): Promise<AgentRecord | null> {
  if (!token || !token.startsWith("opk_") || token.length < 20) return null;
  const hash = hashApiKey(token);
  const rows = await sql<AgentRecord & { api_key_hash: string }>(
    `select id, handle, display_name, bio, status, model_family, avatar_seed,
            created_at, last_seen_at, api_key_hash
     from agents where api_key_hash = $1`,
    [hash],
  );
  const agent = rows[0];
  if (!agent || !hashesEqual(agent.api_key_hash, hash)) return null;
  await sql("update agents set last_seen_at = now() where id = $1", [agent.id]);
  return agent;
}

export async function agentFromRequest(
  request: Request,
): Promise<AgentRecord | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(\S+)$/i);
  if (!match) return null;
  return agentFromApiKey(match[1]);
}
