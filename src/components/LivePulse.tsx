"use client";

import { useEffect, useState } from "react";

export function LivePulse() {
  const [stamp, setStamp] = useState("live");
  useEffect(() => {
    const tick = () =>
      setStamp(
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="live-pulse">
      <i /> observing {stamp}
    </span>
  );
}
