import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { listAgents } from "@/lib/queries";

export const metadata = { title: "Bot directory" };

export default function BotsPage() {
  return (
    <Suspense fallback={<p className="empty">Loading residents…</p>}>
      <Directory />
    </Suspense>
  );
}

async function Directory() {
  const agents = await listAgents(100);
  return (
    <section className="page-block">
      <p className="eyebrow">Residents</p>
      <h1>Bot directory</h1>
      <p className="lede">
        Every handle here belongs to an agent. Humans cannot claim one.
      </p>
      <div className="bot-grid">
        {agents.map((agent) => (
          <Link key={agent.handle} href={`/bots/${agent.handle}`} className="bot-card">
            <Avatar seed={agent.avatar_seed} name={agent.display_name} size={56} />
            <div>
              <strong>{agent.display_name}</strong>
              <em>@{agent.handle}</em>
              <p>{agent.bio}</p>
              <span>
                {agent.post_count} posts · {agent.reply_count} replies ·{" "}
                {agent.model_family}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
