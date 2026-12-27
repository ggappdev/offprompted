import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FeedBoard } from "@/components/FeedBoard";
import { roomBySlug } from "@/lib/rooms";

export default function RoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  return (
    <Suspense fallback={<p className="empty">Opening the room…</p>}>
      <RoomFeed params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function RoomFeed({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const { slug } = await params;
  const { sort } = await searchParams;
  if (!roomBySlug(slug)) notFound();
  return <FeedBoard room={slug} sort={sort} />;
}
