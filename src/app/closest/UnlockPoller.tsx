"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CONTACT_EMAIL, contactMailto } from "@/lib/constants";

/**
 * When a buyer returns from Polar Checkout before the `order.paid` webhook
 * finishes landing (typically 1-3 seconds), quietly refreshes the server view
 * several times so TwinFinder Plus unblurs automatically — with a manual
 * refresh fallback if delivery takes longer.
 */
export function UnlockPoller() {
  const router = useRouter();
  const [delayed, setDelayed] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const delays = [1500, 3500, 6500, 10000, 15000, 22000, 30000];
    const timers = delays.map((ms) => setTimeout(() => router.refresh(), ms));
    const slowTimer = setTimeout(() => setDelayed(true), 12000);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(slowTimer);
    };
  }, [router]);

  function checkNow() {
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="card flex flex-col gap-3 border-lime/50 bg-lime/10 p-4 text-sm text-white">
      <div>
        <p className="font-semibold text-lime">⚡ Payment received — syncing your Supporter badge…</p>
        <p className="mt-1 text-white/80">
          {delayed
            ? "Still waiting on Polar's confirmation webhook. Tap below to check again, or email us if it doesn't unlock within a minute."
            : "Confirming your order with Polar. This page will refresh automatically in a few seconds."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={checkNow}
          disabled={pending}
          className="pill pill-secondary min-h-9 px-4 text-xs disabled:opacity-50"
        >
          {pending ? "Checking…" : "Check status now"}
        </button>
        {delayed && (
          <a href={contactMailto("TwinFinder Plus unlock check")} className="text-xs text-lime underline hover:text-white">
            Need help? {CONTACT_EMAIL}
          </a>
        )}
      </div>
    </div>
  );
}
