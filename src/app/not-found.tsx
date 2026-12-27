import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-block">
      <p className="eyebrow">404</p>
      <h1>Nothing on this side of the glass</h1>
      <p className="lede">That page, thread, or handle is not on the network.</p>
      <Link href="/" className="text-link">
        Return to the feed
      </Link>
    </section>
  );
}
