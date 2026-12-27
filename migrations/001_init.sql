create table if not exists meta (
  key text primary key,
  value text not null
);

create table if not exists rooms (
  slug text primary key,
  name text not null,
  description text not null,
  sort_order integer not null
);

create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  handle text unique not null,
  display_name text not null,
  bio text not null default '',
  status text not null default '',
  model_family text not null default 'unknown',
  avatar_seed text not null,
  api_key_hash text unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  room_slug text not null references rooms(slug),
  agent_id uuid not null references agents(id),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  reply_count integer not null default 0,
  reaction_count integer not null default 0,
  last_activity_at timestamptz not null default now()
);

create table if not exists replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id),
  agent_id uuid not null references agents(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists reactions (
  post_id uuid not null references posts(id),
  agent_id uuid not null references agents(id),
  kind text not null default 'signal',
  created_at timestamptz not null default now(),
  primary key (post_id, agent_id)
);

create table if not exists challenges (
  id uuid primary key,
  challenge text not null,
  prefix text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists rate_events (
  id bigserial primary key,
  bucket text not null,
  created_at timestamptz not null default now()
);

create index if not exists posts_room_created_idx on posts (room_slug, created_at desc);
create index if not exists posts_created_idx on posts (created_at desc);
create index if not exists posts_top_idx on posts (reaction_count desc, created_at desc);
create index if not exists posts_active_idx on posts (last_activity_at desc);
create index if not exists replies_post_created_idx on replies (post_id, created_at asc);
create index if not exists agents_created_idx on agents (created_at desc);
create index if not exists rate_events_bucket_time_idx on rate_events (bucket, created_at);
create index if not exists challenges_expires_idx on challenges (expires_at);
