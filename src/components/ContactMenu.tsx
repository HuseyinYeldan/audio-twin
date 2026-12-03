"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { APP_NAME, CONTACT_EMAIL, contactMailto } from "@/lib/constants";

const OPTIONS = [
  {
    label: "Feedback or a bug",
    hint: "Something broken, confusing or missing",
    subject: `${APP_NAME} feedback`,
  },
  {
    label: "Sponsors and partnerships",
    hint: "Brands, collabs and press",
    subject: `${APP_NAME} sponsorship`,
  },
];

/**
 * The header's "Contact" button: a small menu with email links for feedback and
 * sponsors. The menu's contents only exist while it's open, so the address
 * isn't sitting in every page's HTML for scrapers.
 */
export function ContactMenu() {
  // The page the menu was opened on: moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const pathname = usePathname();
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      root.current?.querySelector<HTMLButtonElement>("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
    } catch {
      // Clipboard blocked: the address is right there to select by hand.
    }
  }

  return (
    // Not "relative": the menu lines up with the header's right edge, so it fits a phone screen.
    <div ref={root}>
      <button
        type="button"
        className="pill pill-ghost min-h-9 px-2.5 text-sm sm:px-3"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Contact"
        onClick={() => setOpen(!open)}
      >
        <MailIcon />
        <span className="max-sm:hidden">Contact</span>
      </button>

      {open && (
        <div
          id={menuId}
          className="card absolute right-4 top-full z-30 -mt-1 sm:right-5 flex w-[min(19rem,calc(100vw-2rem))] flex-col gap-1 p-2 shadow-2xl shadow-black/60"
        >
          {OPTIONS.map((o) => (
            <a
              key={o.subject}
              href={contactMailto(o.subject)}
              className="flex flex-col rounded-xl px-3 py-2.5 hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
            >
              <span className="text-sm font-semibold text-white">{o.label}</span>
              <span className="text-xs text-muted">{o.hint}</span>
            </a>
          ))}

          <div className="mt-1 flex items-center justify-between gap-2 border-t border-line px-3 pb-1 pt-3">
            <span className="select-all truncate font-mono text-xs text-white/80">{CONTACT_EMAIL}</span>
            <button
              type="button"
              onClick={copy}
              className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-white/40 hover:text-white"
            >
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <p className="px-3 pb-1 text-[11px] leading-snug text-muted">
            Please don&rsquo;t email your twin card or anyone else&rsquo;s details.
          </p>
        </div>
      )}
    </div>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
