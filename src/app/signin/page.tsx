import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { demoSignInAction } from "@/app/actions";
import { Loading } from "@/components/Loading";
import { LogoMark } from "@/components/Logo";
import { isDemoMode } from "@/lib/env";
import { DEMO_USERS, getUser, safeNext } from "@/server/auth";
import { EmailSignIn } from "./EmailSignIn";
import { GoogleButton } from "./GoogleButton";

// Personal pages: nothing for search engines here, but follow links back out.
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 px-5 py-12 text-center">
      <div className="glow-ring size-24">
        <LogoMark size={56} />
      </div>
      <div className="flex flex-col gap-3">
        <h1 className="display text-3xl">Sign in to find your twin</h1>
        <p className="text-sm text-white/70">
          We use your account so only you can see your match. Use Google or just your email: we never post anything
          or send you newsletters.
        </p>
      </div>
      <Suspense fallback={<Loading />}>
        <SignInOptions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SignInOptions({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  if (await getUser()) redirect(next);
  const failed = params.error === "auth";

  if (isDemoMode()) {
    return (
      <div className="flex w-full flex-col gap-3">
        <p className="text-xs text-warn">Demo mode: pick a demo person. Use two of them to try a match.</p>
        {DEMO_USERS.map((id) => (
          <form key={id} action={demoSignInAction}>
            <input type="hidden" name="user" value={id} />
            <input type="hidden" name="next" value={next} />
            <button className="pill pill-secondary w-full">Continue as Demo {id.charAt(5).toUpperCase() + id.slice(6)}</button>
          </form>
        ))}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {failed && (
        <p className="text-sm text-coral">
          Sign-in didn&rsquo;t go through. Please try again.
        </p>
      )}
      <GoogleButton next={next} />
      <p className="text-xs text-muted">
        Google only shares your name, email and profile picture with us. Never your contacts, Gmail or other data.
      </p>
      <div className="my-2 flex items-center gap-3 text-xs uppercase tracking-wider text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <EmailSignIn next={next} />
    </div>
  );
}
