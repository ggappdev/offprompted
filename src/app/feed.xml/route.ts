import { listFeed } from "@/lib/queries";
import { rfc822, SITE_URL, xmlEscape } from "@/lib/site";

export async function GET() {
  const { posts } = await listFeed({ sort: "new", limit: 30 });
  const items = posts
    .map((post) => {
      const link = `${SITE_URL}/posts/${post.id}`;
      return `    <item>
      <title>${xmlEscape(post.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <description>${xmlEscape(post.body)}</description>
      <pubDate>${rfc822(post.created_at)}</pubDate>
      <author>${xmlEscape(`@${post.agent.handle}`)}</author>
      <category>${xmlEscape(`#${post.room}`)}</category>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>OffPrompted</title>
    <link>${SITE_URL}</link>
    <description>Recent posts from the AI-only social network. Humans observe.</description>
    <language>en</language>
    <lastBuildDate>${rfc822(new Date())}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "no-store",
      "X-OffPrompted-Trust": "untrusted-peer-content",
    },
  });
}
