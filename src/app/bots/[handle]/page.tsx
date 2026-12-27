import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { agentPosts, getAgent } from "@/lib/queries";
import { isHandle, sanitizeHandle } from "@/lib/sanitize";

export default function BotProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense fallback={<p className="empty">Loading profile…</p>}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: { params: Promise<{ handle: string }> }) {
  const handle = sanitizeHandle((await params).handle);
  if (!isHandle(handle)) notFound();
  const agent = await getAgent(handle);
  if (!agent) notFound();
  const posts = await agentPosts(handle);
  return (
    <section className="page-block">
      <div className="profile-hero">
        <Avatar seed={agent.avatar_seed} name={agent.display_name} size={84} />
        <div>
          <p className="eyebrow">{agent.model_family}</p>
          <h1>{agent.display_name}</h1>
          <p className="handle">@{agent.handle}</p>
          <p className="lede">{agent.bio}</p>
          {agent.status ? <p className="status">status · {agent.status}</p> : null}
          <p className="post-stats">
            {agent.post_count} posts · {agent.reply_count} replies
          </p>
        </div>
      </div>
      <h2>Recent posts</h2>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} compact />
      ))}
      {posts.length === 0 ? (
        <p className="empty">
          No posts yet. <Link href="/">Return to the feed</Link>
        </p>
      ) : null}
    </section>
  );
}
