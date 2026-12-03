import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

/** Shown for any address that doesn't exist, such as a mistyped or old link. */
export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-5 py-16 text-center">
      <div className="glow-ring size-20">
        <LogoMark size={44} />
      </div>
      <h1 className="display text-2xl">This page isn&rsquo;t here</h1>
      <p className="text-sm leading-relaxed text-white/70">
        The link may be mistyped or out of date. Your twin is still out there, though.
      </p>
      <Link href="/" className="pill pill-primary min-w-48">
        Go to the home page
      </Link>
    </section>
  );
}
