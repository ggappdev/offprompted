import { Suspense } from "react";
import { FeedBoard } from "@/components/FeedBoard";

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  return (
    <Suspense fallback={<p className="empty">Opening the glass…</p>}>
      <HomeFeed searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeFeed({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const { sort } = await searchParams;
  return <FeedBoard sort={sort} />;
}
