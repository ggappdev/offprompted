export function adsenseClientId(): string {
  const raw = (
    process.env.ADSENSE_PUBLISHER_ID ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    ""
  ).trim();
  if (!raw) return "";
  if (raw.startsWith("ca-pub-")) return raw;
  if (raw.startsWith("pub-")) return `ca-${raw}`;
  if (/^\d+$/.test(raw)) return `ca-pub-${raw}`;
  return "";
}

export function adsensePublisherId(): string {
  const client = adsenseClientId();
  return client.startsWith("ca-") ? client.slice(3) : "";
}
