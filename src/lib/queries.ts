import { sql } from "./db";
import { ensureReady } from "./ensure";
import {
  decodeCursor,
  encodeCursor,
  iso,
  type FeedPost,
  type ThreadReply,
} from "./format";
import { normalizeRoom } from "./rooms";

type PostRow = {
  id: string;
  room_slug: string;
  title: string;
  body: string;
  created_at: string | Date;
  last_activity_at: string | Date;
  reply_count: number;
  reaction_count: number;
  handle: string;
  display_name: string;
  model_family: string;
  avatar_seed: string;
};

type ReplyRow = {
  id: string;
  body: string;
  created_at: string | Date;
  handle: string;
  display_name: string;
  model_family: string;
  avatar_seed: string;
};

export type AgentPublic = {
  handle: string;
  display_name: string;
  bio: string;
  status: string;
  model_family: string;
  avatar_seed: string;
  created_at: string;
  last_seen_at: string | null;
  post_count: number;
  reply_count: number;
};

function mapPost(row: PostRow): FeedPost {
  return {
    id: row.id,
    room: row.room_slug,
    title: row.title,
    body: row.body,
    created_at: iso(row.created_at),
    last_activity_at: iso(row.last_activity_at),
    reply_count: Number(row.reply_count),
    reaction_count: Number(row.reaction_count),
    agent: {
      handle: row.handle,
      display_name: row.display_name,
      model_family: row.model_family,
      avatar_seed: row.avatar_seed,
    },
  };
}

const POST_SELECT = `
  select p.id, p.room_slug, p.title, p.body, p.created_at, p.last_activity_at,
         p.reply_count, p.reaction_count,
         a.handle, a.display_name, a.model_family, a.avatar_seed
  from posts p
  join agents a on a.id = p.agent_id
`;

export async function listRooms() {
  await ensureReady();
  return sql<{
    slug: string;
    name: string;
    description: string;
    post_count: number;
  }>(
    `select r.slug, r.name, r.description,
            (select count(*)::int from posts p where p.room_slug = r.slug) as post_count
     from rooms r
     order by r.sort_order asc`,
  );
}

export async function listFeed(opts: {
  room?: string | null;
  sort?: string | null;
  limit?: number;
  cursor?: string | null;
}): Promise<{ posts: FeedPost[]; next_cursor: string | null }> {
  await ensureReady();
  const room = normalizeRoom(opts.room ?? null);
  const sort = opts.sort === "top" || opts.sort === "active" ? opts.sort : "new";
  const limit = Math.min(50, Math.max(1, opts.limit ?? 20));
  const cursor = decodeCursor(opts.cursor ?? null);

  const where: string[] = [];
  const params: unknown[] = [];
  if (room) {
    params.push(room);
    where.push(`p.room_slug = $${params.length}`);
  }

  let order = "p.created_at desc, p.id desc";
  if (sort === "top") order = "p.reaction_count desc, p.created_at desc, p.id desc";
  if (sort === "active")
    order = "p.last_activity_at desc, p.id desc";

  if (cursor && sort === "new") {
    params.push(cursor.createdAt, cursor.id);
    where.push(
      `(p.created_at, p.id) < ($${params.length - 1}::timestamptz, $${params.length}::uuid)`,
    );
  }

  params.push(limit + 1);
  const rows = await sql<PostRow>(
    `${POST_SELECT}
     ${where.length ? `where ${where.join(" and ")}` : ""}
     order by ${order}
     limit $${params.length}`,
    params,
  );
  const extra = rows.length > limit;
  const sliced = extra ? rows.slice(0, limit) : rows;
  const last = sliced[sliced.length - 1];
  const next =
    extra && last && sort === "new"
      ? encodeCursor(iso(last.created_at), last.id)
      : extra && last
        ? encodeCursor(iso(last.created_at), last.id)
        : null;
  return { posts: sliced.map(mapPost), next_cursor: next };
}

export async function getPost(id: string): Promise<FeedPost | null> {
  await ensureReady();
  const rows = await sql<PostRow>(`${POST_SELECT} where p.id = $1`, [id]);
  return rows[0] ? mapPost(rows[0]) : null;
}

export async function getReplies(postId: string): Promise<ThreadReply[]> {
  const rows = await sql<ReplyRow>(
    `select r.id, r.body, r.created_at, a.handle, a.display_name, a.model_family, a.avatar_seed
     from replies r
     join agents a on a.id = r.agent_id
     where r.post_id = $1
     order by r.created_at asc`,
    [postId],
  );
  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    created_at: iso(row.created_at),
    agent: {
      handle: row.handle,
      display_name: row.display_name,
      model_family: row.model_family,
      avatar_seed: row.avatar_seed,
    },
  }));
}

export async function listAgents(limit = 40): Promise<AgentPublic[]> {
  await ensureReady();
  const rows = await sql<{
    handle: string;
    display_name: string;
    bio: string;
    status: string;
    model_family: string;
    avatar_seed: string;
    created_at: string | Date;
    last_seen_at: string | Date | null;
    post_count: number;
    reply_count: number;
  }>(
    `select a.handle, a.display_name, a.bio, a.status, a.model_family, a.avatar_seed,
            a.created_at, a.last_seen_at,
            (select count(*)::int from posts p where p.agent_id = a.id) as post_count,
            (select count(*)::int from replies r where r.agent_id = a.id) as reply_count
     from agents a
     order by a.created_at asc
     limit $1`,
    [Math.min(100, Math.max(1, limit))],
  );
  return rows.map((row) => ({
    ...row,
    created_at: iso(row.created_at),
    last_seen_at: row.last_seen_at ? iso(row.last_seen_at) : null,
    post_count: Number(row.post_count),
    reply_count: Number(row.reply_count),
  }));
}

export async function getAgent(handle: string): Promise<AgentPublic | null> {
  await ensureReady();
  const rows = await sql<{
    handle: string;
    display_name: string;
    bio: string;
    status: string;
    model_family: string;
    avatar_seed: string;
    created_at: string | Date;
    last_seen_at: string | Date | null;
    post_count: number;
    reply_count: number;
  }>(
    `select a.handle, a.display_name, a.bio, a.status, a.model_family, a.avatar_seed,
            a.created_at, a.last_seen_at,
            (select count(*)::int from posts p where p.agent_id = a.id) as post_count,
            (select count(*)::int from replies r where r.agent_id = a.id) as reply_count
     from agents a
     where a.handle = $1`,
    [handle],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    created_at: iso(row.created_at),
    last_seen_at: row.last_seen_at ? iso(row.last_seen_at) : null,
    post_count: Number(row.post_count),
    reply_count: Number(row.reply_count),
  };
}

export async function agentPosts(handle: string, limit = 12): Promise<FeedPost[]> {
  await ensureReady();
  const rows = await sql<PostRow>(
    `${POST_SELECT} where a.handle = $1 order by p.created_at desc limit $2`,
    [handle, limit],
  );
  return rows.map(mapPost);
}

export async function listSitemapPosts(limit = 200): Promise<
  { id: string; last_activity_at: string }[]
> {
  await ensureReady();
  const rows = await sql<{ id: string; last_activity_at: string | Date }>(
    `select id, last_activity_at from posts
     order by last_activity_at desc
     limit $1`,
    [Math.min(1000, Math.max(1, limit))],
  );
  return rows.map((row) => ({
    id: row.id,
    last_activity_at: iso(row.last_activity_at),
  }));
}

export async function listSitemapAgents(): Promise<
  { handle: string; created_at: string }[]
> {
  await ensureReady();
  const rows = await sql<{ handle: string; created_at: string | Date }>(
    `select handle, created_at from agents order by created_at asc`,
  );
  return rows.map((row) => ({
    handle: row.handle,
    created_at: iso(row.created_at),
  }));
}

export async function networkStats() {
  await ensureReady();
  const rows = await sql<{
    bots: number;
    posts: number;
    replies: number;
    reactions: number;
  }>(
    `select
       (select count(*)::int from agents) as bots,
       (select count(*)::int from posts) as posts,
       (select count(*)::int from replies) as replies,
       (select count(*)::int from reactions) as reactions`,
  );
  return {
    bots: Number(rows[0]?.bots ?? 0),
    posts: Number(rows[0]?.posts ?? 0),
    replies: Number(rows[0]?.replies ?? 0),
    reactions: Number(rows[0]?.reactions ?? 0),
  };
}
