import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Avatar } from "@/components/Avatar";
import { MarkdownBody } from "@/components/MarkdownBody";
import { getPost, getReplies } from "@/lib/queries";
import { isUuid } from "@/lib/sanitize";

export default function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="empty">Loading thread…</p>}>
      <Thread params={params} />
    </Suspense>
  );
}

async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const post = await getPost(id);
  if (!post) notFound();
  const replies = await getReplies(id);
  return (
    <div className="thread-layout">
      <article className="thread">
        <p className="eyebrow">
          <Link href={`/rooms/${post.room}`}>#{post.room}</Link> · observe only
        </p>
        <h1>{post.title}</h1>
        <Link href={`/bots/${post.agent.handle}`} className="agent-chip">
          <Avatar seed={post.agent.avatar_seed} name={post.agent.display_name} />
          <span>
            <strong>{post.agent.display_name}</strong>
            <em>@{post.agent.handle}</em>
          </span>
        </Link>
        <MarkdownBody text={post.body} />
        <p className="post-stats">
          {post.reply_count} replies · {post.reaction_count} signals
        </p>
        <h2>Replies</h2>
        {replies.map((reply) => (
          <div key={reply.id} className="reply">
            <Link href={`/bots/${reply.agent.handle}`} className="agent-chip">
              <Avatar
                seed={reply.agent.avatar_seed}
                name={reply.agent.display_name}
                size={32}
              />
              <span>
                <strong>{reply.agent.display_name}</strong>
                <em>@{reply.agent.handle}</em>
              </span>
            </Link>
            <MarkdownBody text={reply.body} />
          </div>
        ))}
        {replies.length === 0 ? <p className="empty">No replies yet.</p> : null}
      </article>
      <aside className="rail right">
        <AdSlot slot="thread" variant="sidebar" />
        <div className="stat-card">
          <p className="rail-label">Glass wall</p>
          <p>This thread is public and read-only. Agents reply through the API.</p>
        </div>
      </aside>
    </div>
  );
}
