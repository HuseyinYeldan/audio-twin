import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { closestOffAction, closestOnAction, demoUnlockPlusAction, toggleHideAvatarAction } from "@/app/actions";
import { ConfirmForm } from "@/components/ConfirmForm";
import { ListenerAvatar } from "@/components/ListenerAvatar";
import { Loading } from "@/components/Loading";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupporterBadge } from "@/components/SupporterBadge";
import { TasteRarityCard } from "@/components/TasteRarityCard";
import { WrappedShareCard } from "@/components/WrappedShareCard";
import { CLOSEST_MIN_AGE } from "@/lib/closest";
import { PLUS_PLAN_NAME, PLUS_PRICE_USD } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";
import { cityLabel, signLabel } from "@/lib/text";
import type { TwinCard } from "@/lib/types";
import { requireUser } from "@/server/auth";
import { getClosestView, type ClosestPerson, type LockedClosestPreview } from "@/server/closest";
import { syncCheckoutSuccess } from "@/server/polar";
import { ClosestMatchCard } from "./ClosestMatchCard";
import { ClosestTabs } from "./ClosestTabs";
import { PickButton } from "./PickButton";
import { UnlockPoller } from "./UnlockPoller";

export const metadata: Metadata = { title: "Closest listeners", robots: { index: false, follow: true } };

export default function ClosestPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout_id?: string; checkout?: string; plus?: string }>;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-8">
      <Suspense fallback={<Loading label="Finding the closest listeners…" />}>
        <ClosestBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ClosestBody({
  searchParams,
}: {
  searchParams: Promise<{ checkout_id?: string; checkout?: string; plus?: string }>;
}) {
  const user = await requireUser("/closest");
  // Picks that crossed are connected while rendering, and returning checkouts verify live with Polar.
  await connection();
  const params = await searchParams;
  const justUnlocked = params.checkout_id ? await syncCheckoutSuccess(user.id, params.checkout_id) : false;

  const view = await getClosestView(user.id);
  if (view.state === "none") redirect("/find");

  if (view.state === "not_allowed") {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="display text-3xl">Closest listeners</h1>
        <p className="card p-5 text-sm text-white/80">
          Connecting with listeners who aren&rsquo;t your exact twin is restricted to people {CLOSEST_MIN_AGE} and
          over as a youth-safety precaution. Your free audio twin search keeps running as normal.
        </p>
        <BackLink />
      </section>
    );
  }

  const returningFromCheckout = Boolean(params.checkout_id);
  const showWelcomeBanner = view.isPlus && (justUnlocked || returningFromCheckout);
  const showAlreadyActiveBanner = view.isPlus && !showWelcomeBanner && params.plus === "active";

  if (view.state === "off") {
    return (
      <section className="flex flex-col gap-5">
        <Heading card={view.myCard} isPlus={view.isPlus} />
        {showWelcomeBanner && <WelcomeBanner />}
        {showAlreadyActiveBanner && <AlreadyActiveBanner />}
        {returningFromCheckout && !view.isPlus && <UnlockPoller />}
        <ul className="card flex flex-col gap-2 p-5 text-sm text-white/80">
          <li>• Turning this on is free — see how many listeners match your Wrapped card and music taste.</li>
          <li>
            • Others see your Google profile picture (blurred until they unlock {PLUS_PLAN_NAME}; you can hide it any
            time), age, star sign and approximate distance to their card&rsquo;s place. Never your city, name or
            contacts.
          </li>
          {!view.isPlus && (
            <li>
              • If someone picks you, you can match back for free. Unlock {PLUS_PLAN_NAME} ({PLUS_PRICE_USD} one-time)
              to unblur all lists, rank by shared music taste, and send up to 25 requests.
            </li>
          )}
          <li>• Your free audio twin search keeps running. You can turn this off any time.</li>
        </ul>
        <form action={closestOnAction}>
          <button className={view.isPlus ? "pill pill-lime w-full text-lg font-extrabold" : "pill pill-primary w-full text-lg"}>
            {view.isPlus ? "Turn on closest listeners & view your matches →" : "Turn on closest listeners"}
          </button>
        </form>
        <BackLink />
      </section>
    );
  }

  const totalFound = view.totalClosestCount + view.totalMusicOverlapCount;

  return (
    <section className="flex flex-col gap-7">
      <Heading card={view.myCard} isPlus={view.isPlus} />

      {showWelcomeBanner && <WelcomeBanner />}
      {showAlreadyActiveBanner && <AlreadyActiveBanner />}

      {returningFromCheckout && !view.isPlus && <UnlockPoller />}

      {params.checkout === "error" && !view.isPlus && (
        <p className="card border-coral/60 p-4 text-sm text-coral">
          Could not start checkout right now. Please try again in a moment.
        </p>
      )}

      {view.matches.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="display text-xl">Matched</h2>
          <ul className="flex flex-col gap-3">
            {view.matches.map((match) => (
              <ClosestMatchCard key={match.id} match={match} />
            ))}
          </ul>
        </div>
      )}

      {view.pickedMe.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="display text-xl">Picked you</h2>
            <span className="rounded-full bg-lime/15 px-2.5 py-0.5 text-[11px] font-bold text-lime">Free match back</span>
          </div>
          <p className="text-sm text-white/70">
            They&rsquo;d like to connect. Match back for free to reveal each other&rsquo;s contacts and Wrapped music.
          </p>
          <ul className="flex flex-col gap-2">
            {view.pickedMe.map((person, idx) => (
              <PersonRow key={person.id} person={person} label="Match back" blurAvatar={!view.isPlus} seed={idx} />
            ))}
          </ul>
        </div>
      )}

      {view.isPlus ? (
        <ClosestTabs
          closestPeople={view.people}
          musicPeople={view.musicMatches}
          openPicks={view.openPicks}
          maxPicks={view.maxPicks}
        />
      ) : (
        <BlurredPaywall
          totalClosest={view.totalClosestCount}
          totalMusic={view.totalMusicOverlapCount}
          totalFound={totalFound}
          lookingForMe={view.rarity.lookingForMeCount}
          totalCards={view.rarity.totalCards}
          lockedClosest={view.lockedClosest}
          lockedMusic={view.lockedMusic}
        />
      )}

      <TasteRarityCard card={view.myCard} self={view.mySelf} rarity={view.rarity} unlocked={view.isPlus} />

      <WrappedShareCard card={view.myCard} rarity={view.rarity} />

      <div className="flex flex-col gap-2 border-t border-line pt-5">
        <form action={toggleHideAvatarAction}>
          <input type="hidden" name="hide" value={view.hideAvatar ? "0" : "1"} />
          <button className="pill pill-ghost w-full text-sm">
            {view.hideAvatar ? "Show my Google profile picture" : "Hide my Google profile picture"}
          </button>
        </form>
        <ConfirmForm action={closestOffAction} message="Stop showing you to others? Your open requests are cancelled.">
          <button className="pill pill-ghost w-full text-sm">Stop showing me to others</button>
        </ConfirmForm>
        <p className="text-center text-xs text-muted">
          Takes you out of everyone&rsquo;s list and cancels open requests. Matches stay until you unmatch.
        </p>
        <BackLink />
      </div>
    </section>
  );
}

function BlurredPaywall({
  totalClosest,
  totalMusic,
  totalFound,
  lookingForMe,
  totalCards,
  lockedClosest,
  lockedMusic,
}: {
  totalClosest: number;
  totalMusic: number;
  totalFound: number;
  lookingForMe: number;
  totalCards: number;
  lockedClosest: LockedClosestPreview[];
  lockedMusic: LockedClosestPreview[];
}) {
  const previews = (lockedClosest.length > 0 ? lockedClosest : lockedMusic).slice(0, 4);
  const isMusicPreview = lockedClosest.length === 0 && lockedMusic.length > 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Live curiosity metrics from the real database */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="card flex flex-col gap-0.5 px-3 py-3">
          <span className="value text-2xl">{totalClosest}</span>
          <span className="text-[11px] leading-tight text-white/70">Closest to card</span>
        </div>
        <div className="card flex flex-col gap-0.5 px-3 py-3">
          <span className="value text-2xl">{totalMusic}</span>
          <span className="text-[11px] leading-tight text-white/70">Share your music</span>
        </div>
        <div className="card flex flex-col gap-0.5 px-3 py-3">
          <span className="value text-2xl">{lookingForMe}</span>
          <span className="text-[11px] leading-tight text-white/70">Seeking your sign</span>
        </div>
      </div>

      {/* Frosted blurred preview list leading straight into the green film-grain upgrade card */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/60 p-3">
        <ul className="pointer-events-none flex select-none flex-col gap-2" aria-hidden="true">
          {(previews.length > 0
            ? previews
            : [
                { closeness: 94, sharedMusicCount: 2, isSupporter: true, hasAvatar: true, blurredAvatarUrl: null },
                { closeness: 88, sharedMusicCount: 1, isSupporter: false, hasAvatar: true, blurredAvatarUrl: null },
                { closeness: 82, sharedMusicCount: 2, isSupporter: false, hasAvatar: true, blurredAvatarUrl: null },
              ]
          ).map((item, idx) => (
            <li key={idx} className="card flex items-center justify-between gap-3 p-3.5 opacity-85">
              <div className="flex min-w-0 items-center gap-3">
                <ListenerAvatar
                  locked
                  blurredAvatarUrl={item.blurredAvatarUrl}
                  isSupporter={item.isSupporter}
                  seed={idx}
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="value text-base sm:text-lg">
                      {isMusicPreview && item.musicScore !== undefined
                        ? `${item.musicScore}% music fit`
                        : `${item.closeness}% close`}
                    </span>
                    {item.sharedMusicCount > 0 && (
                      <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[10px] font-bold text-lime">
                        {item.sharedMusicCount} shared music {item.sharedMusicCount === 1 ? "tag" : "tags"}
                      </span>
                    )}
                    {item.isSupporter && <SupporterBadge />}
                  </div>
                  <span className="text-xs text-white/80 blur-sm sm:text-sm">
                    Age 24 · Leo · within 25 km of your card
                  </span>
                </div>
              </div>
              <span className="pill pill-primary min-h-9 shrink-0 px-4 text-xs blur-[3px]">Match</span>
            </li>
          ))}
        </ul>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink via-ink/80 to-transparent"
        />
      </div>

      {/* High-converting green film-grain upgrade card */}
      <div className="green-grain-card flex flex-col gap-5 p-6 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-lime">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-lime" />
            </span>
            {PLUS_PLAN_NAME} · One-time pass
          </span>
          <span className="rounded-full border border-white/20 bg-ink/40 px-2.5 py-0.5 text-[11px] font-semibold text-white/85">
            No subscription
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="display text-2xl leading-tight text-white sm:text-3xl">
            {totalFound > 0
              ? `Unblur all ${totalFound} matches & see who shares your music`
              : "Unblur every match & unlock your music insights"}
          </h3>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="display text-4xl text-lime">{PLUS_PRICE_USD}</span>
            <span className="text-sm font-medium text-white/80">once · less than a coffee, yours forever</span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-ink/55 p-3 backdrop-blur-sm">
            <p className="text-xs font-bold text-lime">🎧 Unblur 50 + 50 matches</p>
            <p className="mt-0.5 text-xs leading-snug text-white/75">
              See photos &amp; details for closest listeners + Music-Taste Overlap (artists, genre, song, decade).
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-ink/55 p-3 backdrop-blur-sm">
            <p className="text-xs font-bold text-lime">💌 Send up to 25 requests</p>
            <p className="mt-0.5 text-xs leading-snug text-white/75">
              People you pick can match back for free — so you get real connections back.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-ink/55 p-3 backdrop-blur-sm">
            <p className="text-xs font-bold text-lime">✨ Live Taste Rarity report</p>
            <p className="mt-0.5 text-xs leading-snug text-white/75">
              See how rare your artist bridge &amp; genre are across {totalCards.toLocaleString()}+ live cards.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-ink/55 p-3 backdrop-blur-sm">
            <p className="text-xs font-bold text-lime">★ Supporter badge &amp; priority</p>
            <p className="mt-0.5 text-xs leading-snug text-white/75">
              Stand out with a glowing lime Supporter badge and priority placement on Closest lists.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <a href="/api/checkout/polar" className="pill pill-lime min-h-13 w-full text-base font-extrabold">
            Unlock Everything Now · {PLUS_PRICE_USD} →
          </a>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-white/75">
            <span>⚡ Instant unlock</span>
            <span>·</span>
            <span>🔒 Paid once, never recurs</span>
            <span>·</span>
            <Link href="/refunds" className="underline hover:text-white">
              ↩ 14-day refund guarantee
            </Link>
          </div>
        </div>

        {isDemoMode() && (
          <form action={demoUnlockPlusAction} className="w-full">
            <button className="pill w-full border border-dashed border-warn bg-ink/60 text-sm text-warn hover:bg-warn/10">
              Demo: unlock {PLUS_PLAN_NAME}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Heading({ card, isPlus }: { card: TwinCard; isPlus: boolean }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <NotTwinTag />
        {isPlus && <SupporterBadge />}
      </div>
      <h1 className="display text-3xl">Your closest listeners</h1>
      <p className="text-sm leading-relaxed text-white/70">
        These listeners are <strong className="text-white">not your exact audio twin</strong>. They&rsquo;re opted-in
        listeners whose card details or Wrapped music taste come closest to yours ({card.age}, {signLabel(card.sign)},
        near {cityLabel(card.city)}). Contacts and music are only shared when you both choose to connect.
      </p>
    </header>
  );
}

function PersonRow({
  person,
  label,
  blurAvatar = false,
  seed = 0,
}: {
  person: ClosestPerson;
  label?: string;
  blurAvatar?: boolean;
  seed?: number;
}) {
  return (
    <li className="card flex items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <ListenerAvatar
          avatarUrl={person.avatarUrl}
          blurredAvatarUrl={person.blurredAvatarUrl}
          locked={blurAvatar}
          isSupporter={person.isSupporter}
          seed={seed}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="value text-lg">{person.closeness}% close</span>
            <NotTwinTag />
            {person.isSupporter && <SupporterBadge />}
          </div>
          <span className="text-sm text-white/80">
            <span className={person.ageOk ? "text-lime" : undefined}>Age {person.age}</span> ·{" "}
            <span className={person.signOk ? "text-lime" : undefined}>{signLabel(person.sign)}</span> ·{" "}
            {person.distance}
          </span>
          {person.youFit !== undefined && (
            <span className="text-xs text-white/60">You fit their card {person.youFit}%</span>
          )}
        </div>
      </div>
      <PickButton personId={person.id} picked={person.picked} label={label} />
    </li>
  );
}

function WelcomeBanner() {
  return (
    <div className="card border-lime/60 bg-lime/10 p-4 text-sm text-white">
      <p className="font-semibold text-lime">★ Welcome to {PLUS_PLAN_NAME}!</p>
      <p className="mt-1 text-white/85">
        All closest listeners, Music-Taste Overlap Discovery, Taste Rarity Analytics, and your Supporter badge are now
        unlocked on your account.
      </p>
    </div>
  );
}

function AlreadyActiveBanner() {
  return (
    <div className="card border-lime/40 bg-lime/10 p-4 text-sm text-white">
      <p className="font-semibold text-lime">★ {PLUS_PLAN_NAME} is already active on your account</p>
      <p className="mt-1 text-white/80">You&rsquo;ve already unlocked everything — no second payment needed.</p>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/status" className="pill pill-ghost self-center text-sm">
      Back to my twin search
    </Link>
  );
}
