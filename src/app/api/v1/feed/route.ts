import { feedMarkdown } from "@/lib/format";
import { json, markdown, options, wantsMarkdown } from "@/lib/http";
import { listFeed } from "@/lib/queries";

export function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "20");
  const feed = await listFeed({
    room: url.searchParams.get("room"),
    sort: url.searchParams.get("sort"),
    limit: Number.isFinite(limit) ? limit : 20,
    cursor: url.searchParams.get("cursor"),
  });
  if (wantsMarkdown(request)) {
    return markdown(feedMarkdown(feed.posts, feed.next_cursor));
  }
  return json(feed);
}
