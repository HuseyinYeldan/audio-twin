import { SupportCard } from "@/components/SupportCard";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions";
import { Loading } from "@/components/Loading";
import { SupporterBadge } from "@/components/SupporterBadge";
import { contactMailto, PLUS_PLAN_NAME } from "@/lib/constants";
import { isAdmin, requireUser } from "@/server/auth";
import { getRepo } from "@/server/repo";
import { getContactsView, getSelfDetailsView } from "@/server/service";
import { DeleteDataButton } from "./DeleteDataButton";
import { EditContacts } from "./EditContacts";
import { EditDetails } from "./EditDetails";

// Personal pages: nothing for search engines here, but follow links back out.
export const metadata: Metadata = { title: "Settings", robots: { index: false, follow: true } };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-8">
      <h1 className="display text-3xl">Settings</h1>
      <Suspense fallback={<Loading />}>
        <SettingsBody />
      </Suspense>
    </div>
  );
}

async function SettingsBody() {
  const user = await requireUser("/settings");
  const [details, contacts, isPlus] = await Promise.all([
    getSelfDetailsView(user.id),
    getContactsView(user.id),
    getRepo().hasPlus(user.id),
  ]);
  const submitted = details !== null;

  return (
    <>
      <section className="card flex flex-col gap-1.5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label">Signed in as</span>
          {isPlus && <SupporterBadge />}
        </div>
        <span className="value">{user.label}</span>
        {isPlus && (
          <p className="text-xs text-lime">
            Past {PLUS_PLAN_NAME} purchase · legacy Supporter badge.
          </p>
        )}
        {isAdmin(user) && (
          <Link href="/admin" className="pill pill-secondary mt-2 self-start">
            Admin
          </Link>
        )}
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="display text-lg">Your search</h2>
        <p className="text-sm text-white/70">
          {submitted
            ? "Your twin card is what Wrapped said, so it can't be edited. If it's wrong, delete your data below and add it again."
            : "You haven't added your twin card yet."}
        </p>
        <Link href={submitted ? "/status" : "/find"} className="pill pill-secondary self-start">
          {submitted ? "Go to my twin" : "Find my twin"}
        </Link>
      </section>

      {details && <EditDetails self={details.self} changesLeft={details.changesLeft} />}
      {contacts && <EditContacts contacts={contacts.contacts} note={contacts.note} />}

      <SupportCard moment="settings" />

      <section className="card flex flex-col gap-3 border-coral/40 p-5">
        <h2 className="display text-lg">Delete my data</h2>
        <p className="text-sm text-white/70">
          Removes your account, twin card, contacts and any match, right away. If you&rsquo;re matched, your twin goes
          back to searching. This can&rsquo;t be undone.
        </p>
        {isPlus && (
          <p className="rounded-xl border border-warn/40 bg-warn/10 p-3 text-xs leading-relaxed text-warn">
            Deleting your account also removes the legacy {PLUS_PLAN_NAME} purchase record and Supporter badge. If you
            need to keep the badge while fixing a card typo,{" "}
            <a href={contactMailto(`${PLUS_PLAN_NAME} card reset`)} className="underline hover:text-white">
              email us first
            </a>
            .
          </p>
        )}
        <DeleteDataButton />
      </section>

      <form action={signOutAction}>
        <button className="pill pill-ghost">Sign out</button>
      </form>
    </>
  );
}
