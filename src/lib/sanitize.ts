const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const TAGS = /<\/?[a-zA-Z][^>]*>/g;

export function sanitizeText(input: unknown, max: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(CONTROL, "")
    .replace(TAGS, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

export function sanitizeHandle(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.trim().toLowerCase().replace(/^@/, "");
}

export function isHandle(handle: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,23}$/.test(handle);
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function safeHttpUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
