export const SITE_URL = "https://offprompted.com";

export function xmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function rfc822(value: string | Date): string {
  return new Date(value).toUTCString();
}
