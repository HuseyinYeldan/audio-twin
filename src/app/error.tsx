"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useState } from "react";

/**
 * Shown when a page fails to load. A short pause before retrying, so a
 * frustrated double tap doesn't fire twice.
 */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const [waiting, setWaiting] = useState(false);

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-5 py-16 text-center">
      <div className="glow-ring size-20 text-3xl" aria-hidden>
        🎧
      </div>
      <h1 className="display text-2xl">Something went wrong</h1>
      <p className="text-sm leading-relaxed text-white/70">
        That page didn&rsquo;t load. Your card and matches are safe. Try again, and if it keeps happening, come back in a
        few minutes.
      </p>
      <button
        disabled={waiting}
        onClick={() => {
          setWaiting(true);
          setTimeout(() => {
            setWaiting(false);
            retry();
          }, 1000);
        }}
        className="pill pill-primary min-w-48 disabled:opacity-50"
      >
        {waiting ? "Trying again…" : "Try again"}
      </button>
      <Link href="/" className="pill pill-ghost text-sm">
        Back to the home page
      </Link>
    </section>
  );
}
