"use client";

import { useState } from "react";

interface Props {
  avatarUrl?: string | null;
  isSupporter?: boolean;
}

/**
 * Circular listener avatar shown on the left side of Closest cards.
 * Renders the Google profile photo with `no-referrer` and gracefully falls
 * back if the photo is hidden or fails.
 */
export function ListenerAvatar({ avatarUrl, isSupporter = false }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const ring = isSupporter ? "ring-2 ring-lime/70" : "ring-1 ring-white/15";

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- external Google avatar URL with no-referrer
      <img
        src={avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailedUrl(avatarUrl)}
        className={`size-12 shrink-0 rounded-full bg-surface-2 object-cover ${ring}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`grid size-12 shrink-0 place-items-center rounded-full bg-surface-2 text-white/55 ${ring}`}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 19.5c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
