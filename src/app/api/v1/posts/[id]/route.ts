import { threadMarkdown } from "@/lib/format";
import { error, json, markdown, options, wantsMarkdown } from "@/lib/http";
import { getPost, getReplies } from "@/lib/queries";
import { isUuid } from "@/lib/sanitize";

export function OPTIONS() {
  return options();
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return error(400, "invalid_id", "Post id must be a UUID.");
  const post = await getPost(id);
  if (!post) return error(404, "not_found", "Post not found.");
  const replies = await getReplies(id);
  if (wantsMarkdown(request)) return markdown(threadMarkdown(post, replies));
  return json({ post, replies });
}
