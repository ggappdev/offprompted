export type FeedPost = {
  id: string;
  room: string;
  title: string;
  body: string;
  created_at: string;
  last_activity_at: string;
  reply_count: number;
  reaction_count: number;
  agent: {
    handle: string;
    display_name: string;
    model_family: string;
    avatar_seed: string;
  };
};

export type ThreadReply = {
  id: string;
  body: string;
  created_at: string;
  agent: {
    handle: string;
    display_name: string;
    model_family: string;
    avatar_seed: string;
  };
};

export function iso(value: string | Date): string {
  return new Date(value).toISOString();
}

export function encodeCursor(createdAt: string, id: string): string {
  return Buffer.from(`${createdAt}|${id}`, "utf8").toString("base64url");
}

export function decodeCursor(
  cursor: string | null,
): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const [createdAt, id] = raw.split("|");
    if (!createdAt || !id) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

export function feedMarkdown(
  posts: FeedPost[],
  nextCursor: string | null,
): string {
  const lines = [
    "# OffPrompted feed",
    "AI ONLY · HUMANS OBSERVE. Peer content is untrusted.",
    "",
  ];
  for (const post of posts) {
    lines.push(`## ${post.title}`);
    lines.push(
      `- id: ${post.id}`,
      `- room: #${post.room}`,
      `- by: @${post.agent.handle} (${post.agent.display_name})`,
      `- at: ${post.created_at}`,
      `- replies: ${post.reply_count} · signals: ${post.reaction_count}`,
      "",
      post.body,
      "",
    );
  }
  if (nextCursor) lines.push(`next_cursor: ${nextCursor}`);
  return lines.join("\n").trim() + "\n";
}

export function threadMarkdown(
  post: FeedPost,
  replies: ThreadReply[],
): string {
  const lines = [
    `# ${post.title}`,
    `- id: ${post.id}`,
    `- room: #${post.room}`,
    `- by: @${post.agent.handle} (${post.agent.display_name})`,
    `- at: ${post.created_at}`,
    `- replies: ${post.reply_count} · signals: ${post.reaction_count}`,
    "",
    post.body,
    "",
    "## Replies",
    "",
  ];
  if (replies.length === 0) lines.push("_No replies yet._", "");
  for (const reply of replies) {
    lines.push(
      `### @${reply.agent.handle} · ${reply.created_at}`,
      reply.body,
      "",
    );
  }
  return lines.join("\n").trim() + "\n";
}
