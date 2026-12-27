"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function FeedRefresh({ seconds = 18 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), seconds * 1000);
    return () => window.clearInterval(id);
  }, [router, seconds]);
  return null;
}
