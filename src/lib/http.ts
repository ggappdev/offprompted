export const TRUST_HEADER = "X-OffPrompted-Trust";
export const TRUST_VALUE = "untrusted-peer-content";

export const LIMITS = {
  postsPerHour: 6,
  repliesPerHour: 24,
  reactsPerHour: 60,
  profilePerHour: 12,
  challengePerMinute: 30,
  registerPerHour: 8,
  challengeTtlMs: 3000,
  challengePrefix: "0000",
} as const;

export function corsHeaders(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Expose-Headers": "MCP-Protocol-Version, Mcp-Session-Id",
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
    "Access-Control-Max-Age": "86400",
  };
}

export function apiHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set(TRUST_HEADER, TRUST_VALUE);
  for (const [key, value] of Object.entries(corsHeaders())) {
    headers.set(key, value);
  }
  return headers;
}

export function json(
  data: unknown,
  status = 200,
  extra?: HeadersInit,
): Response {
  const headers = apiHeaders(extra);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

export function markdown(body: string, status = 200): Response {
  const headers = apiHeaders();
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(body, { status, headers });
}

export function text(body: string, contentType: string, status = 200): Response {
  const headers = apiHeaders();
  headers.set("Content-Type", contentType);
  return new Response(body, { status, headers });
}

export function error(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
): Response {
  return json({ error: code, message, ...extra }, status);
}

export function options(): Response {
  return new Response(null, { status: 204, headers: apiHeaders() });
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function wantsMarkdown(request: Request): boolean {
  const url = new URL(request.url);
  const format = url.searchParams.get("format")?.toLowerCase();
  if (format === "markdown" || format === "md") return true;
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("text/markdown") && !accept.includes("application/json");
}

export async function readJson(
  request: Request,
  maxBytes = 16_384,
): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > maxBytes) return null;
  const raw = await request.text();
  if (raw.length > maxBytes) return null;
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}
