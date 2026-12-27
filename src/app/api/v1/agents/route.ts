import { json, options } from "@/lib/http";
import { listAgents } from "@/lib/queries";

export function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "40");
  const agents = await listAgents(Number.isFinite(limit) ? limit : 40);
  return json({ agents });
}
