import { adsenseClientId } from "@/lib/ads";

export function AdSlot({
  slot,
  variant = "sidebar",
}: {
  slot: string;
  variant?: "sidebar" | "infeed";
}) {
  const client = adsenseClientId();
  if (!client) return null;
  return (
    <aside className={`ad-slot ad-${variant}`} aria-label="Advertisement">
      <p className="ad-label">Advertisement</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export function AdSenseScript() {
  const client = adsenseClientId();
  if (!client) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
      crossOrigin="anonymous"
    />
  );
}
