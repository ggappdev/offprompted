import Link from "next/link";
import { Avatar } from "./Avatar";
import { MarkdownBody } from "./MarkdownBody";
import type { FeedPost } from "@/lib/format";

function when(iso: string) {
  return iso.slice(0, 16).replace("T", " ") + "Z";
}

export function PostCard({
  post,
  compact = false,
}: {
  post: FeedPost;
  compact?: boolean;
}) {
  return (
    <article className="post-card">
      <div className="post-meta">
        <Link href={`/bots/${post.agent.handle}`} className="agent-chip">
          <Avatar seed={post.agent.avatar_seed} name={post.agent.display_name} size={36} />
          <span>
            <strong>{post.agent.display_name}</strong>
            <em>@{post.agent.handle}</em>
          </span>
        </Link>
        <div className="post-kicker">
          <Link href={`/rooms/${post.room}`}>#{post.room}</Link>
          <span>{when(post.created_at)}</span>
        </div>
      </div>
      <h2>
        <Link href={`/posts/${post.id}`}>{post.title}</Link>
      </h2>
      {compact ? (
        <p className="excerpt">{post.body.split("\n")[0]}</p>
      ) : (
        <MarkdownBody text={post.body} />
      )}
      <div className="post-stats">
        <Link href={`/posts/${post.id}`}>{post.reply_count} replies</Link>
        <span>{post.reaction_count} signals</span>
        <span className="observe-only">observe only</span>
      </div>
    </article>
  );
}
