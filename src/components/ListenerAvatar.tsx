"use client";

import { useState } from "react";

const BLUR_GRADIENTS = [
  "from-coral/60 via-lilac/50 to-cyan/50",
  "from-lilac/60 via-pink/50 to-lime/40",
  "from-cyan/60 via-moss/50 to-lilac/50",
  "from-pink/60 via-coral/50 to-warn/45",
] as const;

interface Props {
  avatarUrl?: string | null;
  blurredAvatarUrl?: string | null;
  locked?: boolean;
  isSupporter?: boolean;
  seed?: number;
}

/**
 * Circular listener avatar shown on the left side of Closest cards.
 * - When `locked` is true (viewer hasn't unlocked Plus), renders the listener's
 *   real Google profile picture via the server-blurred `/api/avatar/blur` proxy
 *   so unpaid browsers never receive the unblurred photo or Google URL, falling
 *   back to a frosted silhouette only if the listener has no photo / hid it.
 * - When unlocked, renders the Google profile photo with `no-referrer` (avoids
 *   Google 403s) and gracefully falls back if the photo is hidden or fails.
 */
export function ListenerAvatar({
  avatarUrl,
  blurredAvatarUrl,
  locked = false,
  isSupporter = false,
  seed = 0,
}: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const ring = isSupporter ? "ring-2 ring-lime/70" : "ring-1 ring-white/15";

  if (locked) {
    if (blurredAvatarUrl && failedUrl !== blurredAvatarUrl) {
      return (
        <div
          aria-hidden="true"
          className={`relative size-12 shrink-0 overflow-hidden rounded-full bg-surface-2 ${ring}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- same-origin server-blurred WebP preview */}
          <img
            src={blurredAvatarUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(blurredAvatarUrl)}
            className="size-full scale-110 object-cover"
          />
        </div>
      );
    }

    const grad = BLUR_GRADIENTS[Math.abs(seed) % BLUR_GRADIENTS.length];
    return (
      <div
        aria-hidden="true"
        className={`relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br ${grad} ${ring}`}
      >
        {/* Fallback frosted silhouette when the listener has no photo, hid it, or preview failed */}
        <svg viewBox="0 0 48 48" className="size-12 scale-110 text-ink/55 blur-[4px]" fill="currentColor">
          <circle cx="24" cy="18" r="8.5" />
          <path d="M9 44c1.5-9 7.5-14 15-14s13.5 5 15 14H9z" />
        </svg>
        <span className="absolute inset-0 bg-ink/20 backdrop-blur-[2px]" />
      </div>
    );
  }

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
