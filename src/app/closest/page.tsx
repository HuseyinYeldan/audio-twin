import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { closestOffAction, closestOnAction, toggleHideAvatarAction } from "@/app/actions";
import { ConfirmForm } from "@/components/ConfirmForm";
import { ListenerAvatar } from "@/components/ListenerAvatar";
import { Loading } from "@/components/Loading";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupportCard } from "@/components/SupportCard";
import { SupporterBadge } from "@/components/SupporterBadge";
import { TasteRarityCard } from "@/components/TasteRarityCard";
import { WrappedShareCard } from "@/components/WrappedShareCard";
import { CLOSEST_MIN_AGE } from "@/lib/closest";
import { APP_NAME, PLUS_PLAN_NAME } from "@/lib/constants";
import { cityLabel, signLabel } from "@/lib/text";
import type { TwinCard } from "@/lib/types";
import { requireUser } from "@/server/auth";
import { getClosestView, type ClosestPerson } from "@/server/closest";
import { syncCheckoutSuccess } from "@/server/polar";
import { ClosestMatchCard } from "./ClosestMatchCard";
import { ClosestTabs } from "./ClosestTabs";
import { ListenerMusicChips } from "./ListenerMusicChips";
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
            • Others see your Google profile picture (you can hide it any time), age, star sign, approximate distance
            to their card&rsquo;s place, and the artists, genre and song on your Wrapped card. Never your city, name or
            contacts.
          </li>
          <li>• Browse closest and music-overlap listeners, view taste rarity, and send up to 25 requests for free.</li>
          <li>• Your free audio twin search keeps running. You can turn this off any time.</li>
        </ul>
        <form action={closestOnAction}>
          <button className="pill pill-primary w-full text-lg">Turn on closest listeners</button>
        </form>
        <BackLink />
      </section>
    );
  }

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
          {/* Right after a connection is the happiest moment to ask. */}
          <SupportCard moment="closest" className="mt-2" />
        </div>
      )}

      {view.pickedMe.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="display text-xl">Picked you</h2>
            <span className="rounded-full bg-lime/15 px-2.5 py-0.5 text-[11px] font-bold text-lime">Free match back</span>
          </div>
          <p className="text-sm text-white/70">
            They&rsquo;d like to connect. Match back for free to reveal each other&rsquo;s contacts.
          </p>
          <ul className="flex flex-col gap-2">
            {view.pickedMe.map((person) => (
              <PersonRow key={person.id} person={person} label="Match back" />
            ))}
          </ul>
        </div>
      )}

      <ClosestTabs
        closestPeople={view.people}
        musicPeople={view.musicMatches}
        openPicks={view.openPicks}
        maxPicks={view.maxPicks}
      />

      <TasteRarityCard card={view.myCard} self={view.mySelf} rarity={view.rarity} />

      <WrappedShareCard card={view.myCard} rarity={view.rarity} />

      {view.matches.length === 0 && <SupportCard moment="closest" />}

      <div className="flex flex-col gap-2 border-t border-line pt-5">
        <form action={toggleHideAvatarAction} className="flex flex-col gap-2">
          <input type="hidden" name="hide" value={view.hideAvatar ? "0" : "1"} />
          <p className="text-center text-xs text-muted">
            {view.hideAvatar
              ? "Your Google profile picture is hidden. Others see a plain icon instead."
              : "Others in these lists see your Google profile picture."}
          </p>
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
        listeners who come closest to the twin on your Wrapped card ({card.age}, {signLabel(card.sign)}, near{" "}
        {cityLabel(card.city)}), or who share your music taste. That&rsquo;s why their age, sign and distance are
        compared with your twin&rsquo;s, not yours. Contacts are only shared when you both choose to connect.
      </p>
    </header>
  );
}

function PersonRow({
  person,
  label,
}: {
  person: ClosestPerson;
  label?: string;
}) {
  return (
    <li className="card flex items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <ListenerAvatar
          avatarUrl={person.avatarUrl}
          isSupporter={person.isSupporter}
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
          <ListenerMusicChips music={person.music} />
        </div>
      </div>
      <PickButton personId={person.id} picked={person.picked} label={label} />
    </li>
  );
}

function WelcomeBanner() {
  return (
    <div className="card border-lime/60 bg-lime/10 p-4 text-sm text-white">
      <p className="font-semibold text-lime">★ Thanks for supporting {APP_NAME}!</p>
      <p className="mt-1 text-white/85">
        Your Supporter badge is active. Closest listeners, music overlap, and Taste Rarity Analytics are free for
        everyone.
      </p>
    </div>
  );
}

function AlreadyActiveBanner() {
  return (
    <div className="card border-lime/40 bg-lime/10 p-4 text-sm text-white">
      <p className="font-semibold text-lime">★ Your {PLUS_PLAN_NAME} Supporter badge is active</p>
      <p className="mt-1 text-white/80">All features are free and available to everyone.</p>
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
