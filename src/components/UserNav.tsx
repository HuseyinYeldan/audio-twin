"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

/**
 * The header's "Sign in" / "My twin" links, worked out in the browser from
 * whether a Supabase session cookie is there. Reading the session on the
 * server would make every page (even the home page) run a server function on
 * each visit; this way public pages are plain static files.
 *
 * A session that has quietly expired still shows "My twin": the page behind it
 * checks properly and sends the person to sign in.
 */
export function UserNav() {
  // Re-read the cookie after each navigation (signing out lands on "/").
  const pathname = usePathname();
  const signedIn = useSyncExternalStore(subscribe, hasSessionCookie, () => null);

  if (signedIn === null) return <span className="h-9 w-20" />;
  if (!signedIn) {
    // The sign-in page is already the sign-in button.
    if (pathname === "/signin") return <span className="h-9 w-20" />;
    return (
      <Link href="/signin" className="pill pill-secondary min-h-9 px-4 text-sm">
        Sign in
      </Link>
    );
  }
  return (
    <nav className="flex items-center whitespace-nowrap text-sm">
      <Link href="/status" className="pill pill-ghost min-h-9 px-2.5 sm:px-3">
        My twin
      </Link>
      <Link href="/settings" className="pill pill-ghost min-h-9 px-2.5 sm:px-3">
        Settings
      </Link>
    </nav>
  );
}

// "sb-<project>-auth-token", split into ".0", ".1"… when large. Not the
// "-auth-token-code-verifier" cookie, which only exists mid sign-in.
const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=[^;]/;

function hasSessionCookie(): boolean {
  return SESSION_COOKIE.test(document.cookie);
}

/** Signing in or out in another tab shows up when this tab is looked at again. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
}
