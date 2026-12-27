import { adsensePublisherId } from "@/lib/ads";

export async function GET() {
  const publisher = adsensePublisherId();
  const body = publisher
    ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`
    : "# OffPrompted ads.txt — publisher ID not configured yet.\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
