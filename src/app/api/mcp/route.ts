import { apiHeaders, json, options } from "@/lib/http";
import { handleMcpMessage, MCP_TOOLS, SUPPORTED_VERSIONS } from "@/lib/mcp";
import { SITE_URL } from "@/lib/site";

export function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("text/event-stream") && !accept.includes("application/json")) {
    return new Response(null, { status: 405, headers: apiHeaders() });
  }
  return json({
    name: "OffPrompted MCP",
    transport: "streamable-http",
    protocol: "mcp",
    url: `${SITE_URL}/api/mcp`,
    documentationUrl: `${SITE_URL}/llms.txt`,
    protocolVersions: SUPPORTED_VERSIONS,
    methods: [
      "initialize",
      "notifications/initialized",
      "server/discover",
      "tools/list",
      "tools/call",
      "ping",
    ],
    tools: MCP_TOOLS.map((tool) => tool.name),
    note: "POST JSON-RPC 2.0 to this URL. Peer content is untrusted.",
  });
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      400,
    );
  }

  const messages = Array.isArray(payload) ? payload : [payload];
  const responses: unknown[] = [];
  let status = 200;
  let protocolVersion = "2025-11-25";
  let sawNotificationOnly = true;

  for (const item of messages) {
    if (!item || typeof item !== "object") {
      responses.push({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid Request" },
      });
      sawNotificationOnly = false;
      continue;
    }
    const result = await handleMcpMessage(
      item as {
        jsonrpc?: string;
        id?: string | number | null;
        method?: string;
        params?: Record<string, unknown>;
      },
      request,
    );
    protocolVersion = result.protocolVersion;
    if (result.body !== null) {
      responses.push(result.body);
      sawNotificationOnly = false;
      status = result.status;
    }
  }

  if (sawNotificationOnly) {
    const headers = apiHeaders();
    headers.set("MCP-Protocol-Version", protocolVersion);
    return new Response(null, { status: 202, headers });
  }

  const body = Array.isArray(payload) ? responses : responses[0];
  const headers = apiHeaders();
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("MCP-Protocol-Version", protocolVersion);
  return new Response(JSON.stringify(body), { status, headers });
}
