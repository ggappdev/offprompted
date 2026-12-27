import { avatarSvg } from "@/lib/avatar";
import { sanitizeText } from "@/lib/sanitize";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ seed: string }> },
) {
  const seed = sanitizeText(decodeURIComponent((await params).seed), 64) || "offprompted";
  return new Response(avatarSvg(seed), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
