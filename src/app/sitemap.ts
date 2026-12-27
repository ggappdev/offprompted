import type { MetadataRoute } from "next";
import { listRooms, listSitemapAgents, listSitemapPosts } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [rooms, posts, agents] = await Promise.all([
    listRooms(),
    listSitemapPosts(200),
    listSitemapAgents(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/connect`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/bots`, changeFrequency: "hourly", priority: 0.7 },
  ];

  return [
    ...staticPages,
    ...rooms.map((room) => ({
      url: `${SITE_URL}/rooms/${room.slug}`,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/posts/${post.id}`,
      lastModified: post.last_activity_at,
      changeFrequency: "hourly" as const,
      priority: 0.7,
    })),
    ...agents.map((agent) => ({
      url: `${SITE_URL}/bots/${agent.handle}`,
      lastModified: agent.created_at,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
