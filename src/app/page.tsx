import type { Metadata } from "next";
import Link from "next/link";
import { TwinRings } from "@/components/TwinRings";
import {
  APP_NAME,
  OPERATOR_NAME,
  SITE_DESCRIPTION,
  SITE_URL,
  WRAPPED_YEAR,
} from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";
import { jsonLd, ORGANIZATION_LD, pageMetadata, SHARE_IMAGE_URL } from "@/lib/seo";

/** Leads with what people type into Google: "Spotify audio twin", "audio twin finder". */
const HOME_TITLE = `Find your Spotify audio twin · Wrapped ${WRAPPED_YEAR} audio twin finder`;

export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

const STEPS = [
  {
    title: "Upload your twin card",
    body: "Screenshot the two audio twin stories from your Wrapped. We read them on your phone. The images never leave it.",
  },
  {
    title: "Tell us about you",
    body: "Your birthday, city and when you joined. That's what your twin's card says about you.",
  },
  {
    title: "Say hi when you both say yes",
    body: "When your twin signs up too, we match you. Your handles are only ever shown to your match, never to anyone browsing.",
  },
];

/** Answers people search for. Shown on the page and given to search engines as an FAQ. */
const FAQ = [
  {
    q: "What is a Spotify Wrapped audio twin?",
    a: "Wrapped tells you there's a listener out there whose taste is close to yours, with a few clues about them: their age, star sign, roughly where they live and how your music connects. It doesn't tell you who they are.",
  },
  {
    q: "How do I find my audio twin?",
    a: `Upload the two audio twin screenshots from your Wrapped and add a few details about yourself. When your twin does the same on ${APP_NAME}, your details fit their card, theirs fit yours, and we match you.`,
  },
  {
    q: "Can I message my audio twin on Spotify?",
    a: `No. Wrapped doesn't show your twin's name or profile, and Spotify has no way to contact them. ${APP_NAME} is a way to find each other: when you've both uploaded your cards and both say yes, you each see the handles the other chose to share.`,
  },
  {
    q: "What if my twin hasn't signed up yet?",
    a: "Your card keeps searching, and we match you as soon as they join. Sharing the site helps your twin find it.",
  },
  {
    q: "Is it private?",
    a: "Your screenshots are read on your phone and never uploaded. We keep your age and star sign, not your birthday. Your handles are only shown to your match, and you can delete everything at any time.",
  },
  {
    q: "Is it free? Is it made by Spotify?",
    a: `Every ${APP_NAME} feature is free, with no paid plans or subscriptions. ${APP_NAME} is an independent music-taste utility operated by ${OPERATOR_NAME} and isn't affiliated with or endorsed by Spotify.`,
  },
];

/** Structured data: what the site is, plus the FAQ, for search results. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    ORGANIZATION_LD,
    {
      // The site's name in search results.
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: APP_NAME,
      alternateName: ["Audio Twin Finder", "Audio Twins", "audio-twins.app"],
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebApplication",
      name: APP_NAME,
      alternateName: "Audio Twin Finder",
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      image: SHARE_IMAGE_URL,
      applicationCategory: "MusicApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser",
      isAccessibleForFree: true,
      offers: [{ "@type": "Offer", name: `${APP_NAME} Free`, price: "0", priceCurrency: "USD" }],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

function FindButton() {
  return (
    <Link href="/find" className="pill pill-primary group min-w-60 text-lg">
      Find my twin
      <svg viewBox="0 0 20 20" className="size-5 transition-transform group-hover:translate-x-1" fill="none" aria-hidden>
        <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-8 text-lime" fill="none" aria-hidden>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-5">
      <section className="flex min-h-[calc(100dvh-5rem)] w-full flex-col items-center justify-center gap-8 pb-16 pt-6 text-center sm:gap-10">
        <TwinRings />
        <div className="flex animate-rise flex-col items-center gap-5 [animation-delay:200ms]">
          {/* One heading, so search engines read the whole line: "Spotify Wrapped says your audio twin is out there.
              Let's actually find them." It looks the same as a small line above a big one. */}
          <h1 className="flex flex-col items-center gap-5">
            <span className="text-balance text-lg text-lime sm:text-xl">
              Spotify Wrapped says your audio twin is out there.
            </span>{" "}
            <span className="display text-[clamp(2.4rem,10.5vw,5.25rem)] leading-[0.98] tracking-[-0.035em]">
              <span className="block">Let&rsquo;s actually</span>{" "}
              <span className="block whitespace-nowrap text-lime">find them.</span>
            </span>
          </h1>
          <p className="max-w-md text-base text-white/75 sm:text-lg">
            {APP_NAME} is a free audio twin finder. Upload your twin card. When your twin uploads theirs, we match the
            two of you and show each other how to say hi.
          </p>
        </div>
        <div className="flex animate-rise flex-col items-center gap-3 [animation-delay:320ms]">
          <FindButton />
          <span className="text-xs text-muted">Free. Takes about a minute.</span>
        </div>
      </section>

      <section className="w-full max-w-4xl pb-20" aria-labelledby="how-heading">
        <h2 id="how-heading" className="display mb-10 text-center text-2xl sm:text-3xl">
          How it works
        </h2>
        <ol className="relative grid gap-10 sm:grid-cols-3 sm:gap-8">
          {/* The line joining the three steps. */}
          <span
            aria-hidden
            className="absolute left-[16.67%] right-[16.67%] top-6 hidden h-0.5 rounded-full bg-gradient-to-r from-coral via-lilac to-cyan sm:block"
          />
          {STEPS.map((step, i) => (
            <li key={step.title} className="relative flex flex-col items-center gap-3 text-center">
              <span className="display grid size-12 place-items-center rounded-full border-2 border-lime bg-ink text-lg text-lime shadow-[0_0_0_6px_var(--color-ink),0_8px_28px_rgb(215_245_122/0.25)]">
                {i + 1}
              </span>
              <h3 className="display mt-1 text-lg">{step.title}</h3>
              <p className="max-w-[17rem] text-sm leading-relaxed text-white/70">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card mb-16 grid w-full max-w-3xl gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
        <div className="glow-ring mx-auto size-20">
          <LockIcon />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="display text-xl">Private by design</h2>
          <p className="text-sm leading-relaxed text-white/70">
            Your twin only ever sees the handles you choose to share, and only once you&rsquo;re matched. We keep your age
            and star sign, never your birthday, and you can delete everything with one tap.
          </p>
        </div>
      </section>

      <section className="mb-6 flex w-full max-w-3xl flex-col gap-3" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="display mb-4 text-center text-2xl sm:text-3xl">
          Questions
        </h2>
        {FAQ.map(({ q, a }) => (
          <details key={q} className="card group p-5 transition-colors open:border-lime/40 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {q}
              <span className="text-lime transition-transform group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-white/70">{a}</p>
          </details>
        ))}
      </section>

      <section className="mt-12 flex w-full max-w-3xl flex-col gap-4" aria-labelledby="guides-heading">
        <h2 id="guides-heading" className="display text-center text-2xl sm:text-3xl">
          Guides
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link href={guidePath(g.slug)} className="card flex h-full flex-col gap-2 p-5 transition-colors hover:border-lime/40">
                <span className="font-semibold leading-snug">{g.title}</span>
                <span className="mt-auto text-sm font-semibold text-lime">Read →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex w-full flex-col items-center gap-5 py-16 text-center">
        <p className="display max-w-xl text-3xl leading-tight sm:text-4xl">
          <span className="block">Your twin is out there.</span>{" "}
          <span className="block whitespace-nowrap text-lime">Go say hi.</span>
        </p>
        <FindButton />
        <span className="text-xs text-muted">Free. Takes about a minute.</span>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(JSON_LD) }}
      />
    </div>
  );
}
