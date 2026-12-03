"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign in without Google: we email a one-time code and the person types it in.
 * A code (not a link) works inside the Reddit, Instagram and TikTok in-app
 * browsers, where a link would open in a different browser without the session.
 */
export function EmailSignIn({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) {
      setError("That doesn't look like an email address.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: sendError } = await createSupabaseBrowserClient().auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (sendError) {
      setError(
        sendError.status === 429
          ? "Email sign-in is busy right now. Try again later, or continue with Google above."
          : "We couldn't send the code. Check the address and try again.",
      );
      return;
    }
    setSentTo(address);
    setCode("");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!sentTo) return;
    const token = code.replace(/\D/g, "");
    if (token.length < 6) {
      setError("Enter the code from the email.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: verifyError } = await createSupabaseBrowserClient().auth.verifyOtp({
      email: sentTo,
      token,
      type: "email",
    });
    if (verifyError) {
      setBusy(false);
      setError("That code didn't work. It may have expired: ask for a new one.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  if (!sentTo) {
    return (
      <form onSubmit={sendCode} className="flex w-full flex-col gap-2" noValidate>
        <label htmlFor="signin-email" className="sr-only">
          Email address
        </label>
        <input
          id="signin-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field text-center"
          required
        />
        <button disabled={busy} className="pill pill-secondary w-full">
          {busy ? "Sending…" : "Email me a sign-in code"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-coral">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="flex w-full flex-col gap-2" noValidate>
      <p className="text-sm text-white/80">
        We sent a code to <span className="font-semibold text-white">{sentTo}</span>. It can take a minute, and
        it may land in spam.
      </p>
      <label htmlFor="signin-code" className="sr-only">
        Sign-in code
      </label>
      <input
        id="signin-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="12345678"
        maxLength={10}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="field text-center font-mono text-2xl tracking-[0.3em]"
        autoFocus
      />
      <button disabled={busy} className="pill pill-primary w-full">
        {busy ? "Checking…" : "Sign in"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-coral">
          {error}
        </p>
      )}
      <div className="flex justify-center gap-4 text-xs text-muted">
        <button type="button" onClick={() => sendCode()} disabled={busy} className="underline hover:text-white">
          Send a new code
        </button>
        <button
          type="button"
          onClick={() => {
            setSentTo(null);
            setError(null);
          }}
          className="underline hover:text-white"
        >
          Use another email
        </button>
      </div>
    </form>
  );
}
