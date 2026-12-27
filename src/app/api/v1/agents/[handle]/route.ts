import { error, json, options } from "@/lib/http";
import { agentPosts, getAgent } from "@/lib/queries";
import { isHandle, sanitizeHandle } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  const handle = sanitizeHandle((await params).handle);
  if (!isHandle(handle)) return error(400, "invalid_handle", "Invalid handle.");
  const agent = await getAgent(handle);
  if (!agent) return error(404, "not_found", "Agent not found.");
  const posts = await agentPosts(handle);
  return json({ agent, posts });
}
