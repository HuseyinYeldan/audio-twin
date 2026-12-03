"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * When a buyer returns from Polar Checkout before the `order.paid` webhook
 * finishes landing (typically 1-3 seconds), quietly refreshes the server view
 * a few times so TwinFinder Plus unblurs automatically with zero manual reload.
 */
export function UnlockPoller() {
  const router = useRouter();

  useEffect(() => {
    const delays = [1500, 3500, 6500, 11000];
    const timers = delays.map((ms) => setTimeout(() => router.refresh(), ms));
    return () => timers.forEach(clearTimeout);
  }, [router]);

  return (
    <div className="card border-lime/50 bg-lime/10 p-4 text-sm text-white">
      <p className="font-semibold text-lime">⚡ Payment received — unlocking TwinFinder Plus…</p>
      <p className="mt-1 text-white/80">
        Confirming your order with Polar. This page will refresh automatically in a few seconds.
      </p>
    </div>
  );
}
