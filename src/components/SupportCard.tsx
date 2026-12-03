"use client";

import { useSyncExternalStore } from "react";
import { APP_NAME, SUPPORT_URL } from "@/lib/constants";

/**
 * A tip jar that asks at the right moment and backs off: each place has its own
 * pitch, and "Not now" hides every card for 30 days (the footer link stays).
 * Tips are voluntary and unlock nothing.
 */
type Moment = "found" | "closest" | "settings";

const PITCH: Record<Moment, { title: string; body: string; cta: string }> = {
  found: {
    title: "Found your twin? 🎉",
    body: `That's what ${APP_NAME} is for. If it made your day, a coffee helps the next person find theirs.`,
    cta: "Say thanks with a coffee",
  },
  closest: {
    title: "Enjoying your closest listeners?",
    body: `${APP_NAME} is free, with no paid plans. A coffee helps pay for the servers that run these lists.`,
    cta: "Buy me a coffee",
  },
  settings: {
    title: `Support ${APP_NAME}`,
    body: "No subscriptions, no paid features. If you like it, a one-off tip keeps it free for everyone.",
    cta: "Leave a tip",
  },
};

const KEY = "support-hidden-until";
const HIDE_DAYS = 30;
const listeners = new Set<() => void>();

function hiddenNow(): boolean {
  try {
    return Number(localStorage.getItem(KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function hideForAWhile() {
  try {
    localStorage.setItem(KEY, String(Date.now() + HIDE_DAYS * 24 * 60 * 60 * 1000));
  } catch {
    // Private mode: it just shows again next time.
  }
  listeners.forEach((notify) => notify());
}

export function SupportCard({ moment, className = "" }: { moment: Moment; className?: string }) {
  const hidden = useSyncExternalStore(subscribe, hiddenNow, () => false);
  if (hidden) return null;
  const pitch = PITCH[moment];

  return (
    <aside
      className={`relative flex w-full flex-col gap-3 overflow-hidden rounded-3xl border border-[#ffdd00]/25 bg-[#ffdd00]/[0.06] p-5 text-left ${className}`}
      aria-label={`Support ${APP_NAME}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#ffdd00] text-2xl" aria-hidden>
          ☕
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-semibold text-white">{pitch.title}</h2>
          <p className="text-sm leading-relaxed text-white/75">{pitch.body}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="pill min-h-11 flex-1 bg-[#ffdd00] px-5 text-sm font-extrabold text-ink transition-transform hover:-translate-y-0.5 hover:bg-[#ffe633]"
        >
          {pitch.cta} ☕
        </a>
        <button type="button" onClick={hideForAWhile} className="pill pill-ghost min-h-11 px-4 text-sm text-white/60">
          Not now
        </button>
      </div>
      <p className="text-[11px] text-white/45">Tips are optional and don&rsquo;t unlock anything. Everything stays free.</p>
    </aside>
  );
}

/** A small always-there link for the footer. */
export function SupportLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-10 items-center gap-1 px-1 font-semibold text-[#ffdd00]/85 hover:text-[#ffdd00] ${className}`}
    >
      ☕ Support {APP_NAME}
    </a>
  );
}

/** A slim ask near the top of a page: visible without pushing the content down. */
export function SupportNudge({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="pill min-h-10 gap-2 bg-[#ffdd00] px-5 text-sm font-extrabold text-ink transition-transform hover:-translate-y-0.5 hover:bg-[#ffe633]"
      >
        <span aria-hidden>☕</span> Buy me a coffee
      </a>
      <p className="text-xs text-white/55">
        {APP_NAME} is free and run by one person. Tips help pay for the servers.
      </p>
    </div>
  );
}
