import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { acceptMatchAction, closestOnAction, declineMatchAction, simulateTwinAction } from "@/app/actions";
import { ConfirmForm } from "@/components/ConfirmForm";
import { Loading } from "@/components/Loading";
import { LogoMark } from "@/components/Logo";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupporterBadge } from "@/components/SupporterBadge";
import { WrappedShareCard } from "@/components/WrappedShareCard";
import { isDemoMode } from "@/lib/env";
import type { MatchCheck } from "@/lib/matching";
import { cityLabel, signLabel } from "@/lib/text";
import { requireUser } from "@/server/auth";
import type { ClosestSummary } from "@/server/closest";
import { getStatusView } from "@/server/service";
import { MatchReveal } from "./MatchReveal";
import { PageisleSponsor } from "./PageisleSponsor";
import { ShareButton } from "./ShareButton";

// Personal pages: nothing for search engines here, but follow links back out.
export const metadata: Metadata = { title: "Your twin", robots: { index: false, follow: true } };

export default function StatusPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-10">
      <Suspense fallback={<Loading label="Checking for your twin…" />}>
        <Status />
      </Suspense>
    </div>
  );
}

async function Status() {
  const user = await requireUser("/status");
  // The view checks match expiry against the clock, so it renders per request.
  await connection();
  const view = await getStatusView(user.id);

  if (view.state === "none") redirect("/find");

  if (view.state === "searching") {
    return (
      <section className="flex flex-1 animate-rise flex-col items-center gap-7 py-10 text-center">
        <div className="relative grid size-40 place-items-center">
          <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-coral" />
          <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-cyan [animation-delay:1.2s]" />
          <div className="glow-ring size-32">
            <LogoMark size={64} />
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          {view.closest.isPlus && <SupporterBadge />}
          <p className="text-lime">Still searching…</p>
          <h1 className="display text-3xl">Your twin hasn&rsquo;t signed up yet</h1>
          <p className="text-sm leading-relaxed text-white/70">
            The moment they do, we&rsquo;ll match you
            {view.autoReveal
              ? ". If it's a strong mutual match, they'll see your contacts and can message you straight away."
              : " and you'll both be asked to say yes before any contacts are shown."}{" "}
            Check back here any time.
          </p>
        </div>

        <div className="card grid w-full grid-cols-2 gap-4 p-5 text-left">
          <div className="col-span-2 flex flex-col gap-1">
            <span className="label">Looking for someone close to</span>
            <span className="value text-xl">{cityLabel(view.myCard.city)}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="label">Age</span>
            <span className="value">{view.myCard.age}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="label">Star sign</span>
            <span className="value">{signLabel(view.myCard.sign)}</span>
          </div>
        </div>

        {/* High-intent entry moved right to the top with animated green film-grain styling */}
        <ClosestEntry closest={view.closest} />

        <div className="flex w-full flex-col items-center gap-3 pt-1">
          <p className="text-sm text-white/70">Your twin needs to find this app too. Spread the word.</p>
          <ShareButton />
          <WrappedShareCard card={view.myCard} unlocked={view.closest.isPlus} />
        </div>

        <PageisleSponsor />

        {isDemoMode() && (
          <form action={simulateTwinAction} className="w-full">
            <button className="pill w-full border border-dashed border-warn text-warn hover:bg-warn/10">
              Demo: simulate my twin signing up
            </button>
          </form>
        )}
      </section>
    );
  }

  if (view.state === "pending") {
    return (
      <section className="flex animate-rise flex-col gap-6 py-8">
        <header className="flex flex-col items-center gap-4 text-center">
          <div className="glow-ring size-24 text-4xl" aria-hidden>
            👀
          </div>
          <p className="text-lime">{view.fit === "both" ? "We think we found your audio twin" : "Possible match"}</p>
          {/* A one-way score only covers location and listening time, so a percentage would overstate it. */}
          <h1 className="display text-3xl">
            {view.fit === "both"
              ? `${view.score}% match`
              : view.fit === "mine"
                ? "Could this be your twin?"
                : "You might be their audio twin"}
          </h1>
          <p className="text-sm text-white/70">
            {view.fit === "both"
              ? "Their details fit your card, and yours fit theirs."
              : view.fit === "mine"
                ? "Their details fit your card, but their card may describe someone else."
                : "Your details fit their Wrapped card, even though your own card points to someone else."}{" "}
            Nothing is shared until you both say yes.
          </p>
        </header>
        <Checks checks={view.checks} />
        {view.iAccepted ? (
          <p className="card p-5 text-center text-sm text-white/80">
            You said yes. Waiting for them to answer. This match expires on{" "}
            {new Date(view.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })} if they don&rsquo;t
            answer.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <form action={acceptMatchAction}>
              <input type="hidden" name="matchId" value={view.matchId} />
              <button className="pill pill-primary w-full text-lg">Yes, reveal us</button>
            </form>
            <ConfirmForm action={declineMatchAction} message="Not interested? You won't be matched with this person again.">
              <input type="hidden" name="matchId" value={view.matchId} />
              <button className="pill pill-ghost w-full">Not interested</button>
            </ConfirmForm>
          </div>
        )}
        {view.closest.on && <ClosestEntry closest={view.closest} />}
        <PageisleSponsor />
      </section>
    );
  }

  return (
    <>
      <MatchReveal view={view} />
      {view.closest.on && <ClosestEntry closest={view.closest} />}
      <PageisleSponsor className="mt-6" />
    </>
  );
}

/** Stacked frosted avatar silhouettes peeking inside the flashy Closest card. */
function PeekAvatars() {
  const grads = [
    "from-lime/80 via-moss/80 to-cyan/70",
    "from-coral/80 via-lilac/70 to-pink/70",
    "from-cyan/80 via-lilac/75 to-lime/70",
  ];
  return (
    <div className="flex -space-x-2.5" aria-hidden="true">
      {grads.map((grad, i) => (
        <span
          key={i}
          className={`relative grid size-9 place-items-center overflow-hidden rounded-full bg-gradient-to-br ${grad} ring-2 ring-[#0e2416]`}
        >
          <svg viewBox="0 0 36 36" className="size-9 scale-110 text-ink/55 blur-[2.5px]" fill="currentColor">
            <circle cx="18" cy="13.5" r="6" />
            <path d="M6 34c1.2-6.8 5.6-10.5 12-10.5S28.8 27.2 30 34H6z" />
          </svg>
        </span>
      ))}
    </div>
  );
}

/** Flashy animated green film-grain card leading straight into /closest. */
function ClosestEntry({ closest }: { closest: ClosestSummary }) {
  if (!closest.allowed) return null;

  if (closest.on) {
    const news = [
      closest.matched > 0 ? `${closest.matched} matched` : null,
      closest.pickedMe > 0 ? `${closest.pickedMe} picked you!` : null,
    ].filter(Boolean);

    return (
      <Link href="/closest" className="green-grain-card group flex w-full flex-col gap-4 p-5 text-left hover:-translate-y-0.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-lime" />
              </span>
              Live now
            </span>
            <NotTwinTag />
            {closest.isPlus && <SupporterBadge />}
          </div>
          <PeekAvatars />
        </div>

        <div className="flex flex-col gap-1">
          <span className="display text-xl text-white sm:text-2xl">Your closest listeners</span>
          <span className="text-sm leading-relaxed text-white/85">
            {news.length > 0 ? (
              <strong className="text-lime">{news.join(" · ")}</strong>
            ) : (
              "See who matches your Wrapped card & shares your top artists right now."
            )}
          </span>
        </div>

        <span className="pill pill-lime min-h-11 w-full text-sm font-extrabold">
          {closest.pickedMe > 0
            ? `See who picked you (${closest.pickedMe})`
            : closest.isPlus
              ? "Browse closest & music overlap"
              : "See who comes closest to your card"}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      </Link>
    );
  }

  return (
    <div className="green-grain-card flex w-full flex-col gap-4 p-5 text-left">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-lime" />
            </span>
            Active right now
          </span>
          <NotTwinTag />
        </div>
        <PeekAvatars />
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="display text-xl text-white sm:text-2xl">Meet your closest listeners</h2>
        <p className="text-sm leading-relaxed text-white/85">
          Don&rsquo;t wait for your 1-in-a-million twin. See real listeners who match your Wrapped card &amp; music
          taste right now — contacts are only shared if you both connect.
        </p>
      </div>

      <form action={closestOnAction}>
        <button className="pill pill-lime min-h-12 w-full text-base font-extrabold">
          Reveal my closest listeners →
        </button>
      </form>

      <p className="text-xs text-white/65">
        Free to turn on. Others see your Google avatar (blurred until unlocked; hideable anytime), age, star sign and
        rough distance. Never your city or contacts.
      </p>
    </div>
  );
}

function Checks({ checks }: { checks: MatchCheck[] }) {
  return (
    <ul className="card flex flex-col divide-y divide-line px-5">
      {checks.map((check) => (
        <li key={check.label} className="flex items-center justify-between gap-4 py-3">
          <span className="label">{check.label}</span>
          <span className={`flex items-center gap-2 text-right font-semibold ${check.ok ? "text-lime" : "text-white/50"}`}>
            {check.value}
            <span aria-label={check.ok ? "matches" : "doesn't match"}>{check.ok ? "✓" : "–"}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
