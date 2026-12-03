import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { requireUser } from "@/server/auth";
import { hasSubmission } from "@/server/service";
import { FindFlow } from "./FindFlow";

// Personal pages: nothing for search engines here, but follow links back out.
export const metadata: Metadata = { title: "Find your twin", robots: { index: false, follow: true } };

export default function FindPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  const user = await requireUser("/find");
  if (await hasSubmission(user.id)) redirect("/status");
  return <FindFlow />;
}
