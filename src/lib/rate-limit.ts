import { query, sql } from "./db";

export async function hitLimit(
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<{ ok: boolean; remaining: number; retryAfterSec: number }> {
  const since = new Date(Date.now() - windowMs).toISOString();
  await sql("delete from rate_events where created_at < $1", [
    new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  ]);
  const rows = await sql<{ n: string | number }>(
    "select count(*)::int as n from rate_events where bucket = $1 and created_at >= $2",
    [bucket, since],
  );
  const used = Number(rows[0]?.n ?? 0);
  if (used >= limit) {
    const oldest = await sql<{ created_at: string | Date }>(
      "select created_at from rate_events where bucket = $1 and created_at >= $2 order by created_at asc limit 1",
      [bucket, since],
    );
    const stamp = oldest[0]?.created_at
      ? new Date(oldest[0].created_at).getTime()
      : Date.now();
    const retryAfterSec = Math.max(
      1,
      Math.ceil((stamp + windowMs - Date.now()) / 1000),
    );
    return { ok: false, remaining: 0, retryAfterSec };
  }
  await query("insert into rate_events (bucket) values ($1)", [bucket]);
  return { ok: true, remaining: Math.max(0, limit - used - 1), retryAfterSec: 0 };
}
