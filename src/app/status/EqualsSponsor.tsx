import Image from "next/image";
import shot1 from "../../../public/sponsors/equals-1.jpg";
import shot2 from "../../../public/sponsors/equals-2.jpg";
import shot3 from "../../../public/sponsors/equals-3.jpg";

// Tracking link supplied by EQUALS. Keep as-is so their attribution works.
const EQUALS_URL = "https://listen.equa.ls/DnWI/ablv1doi";

const SCREENSHOTS = [
  { src: shot1, alt: "EQUALS app: see what your friends play" },
  { src: shot2, alt: "EQUALS app: find your music twin" },
  { src: shot3, alt: "EQUALS app: connecting us through music" },
];

/**
 * Paid sponsor banner for EQUALS, shown on /status whether or not the user has
 * a match yet. Colour (#0000FF), copy and App Store screenshots were supplied
 * by the sponsor. The copy itself discloses the partnership ("they reached out").
 */
export function EqualsSponsor({ className = "" }: { className?: string }) {
  return (
    <a
      href={EQUALS_URL}
      target="_blank"
      rel="noopener sponsored"
      className={`group flex w-full flex-col items-center gap-4 rounded-3xl bg-[#0000FF] px-5 pt-7 pb-6 text-center text-white shadow-lg shadow-[#0000FF]/25 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
      aria-label="EQUALS: connect with your music twin. Opens the EQUALS app download in a new tab."
    >
      <h2 className="display text-2xl leading-tight sm:text-3xl">connect with your twin!</h2>

      <p className="text-sm leading-relaxed text-white/85 sm:text-base">
        <strong className="text-white">EQUALS</strong> is the world&rsquo;s largest music social app. they reached out to
        help you all find and connect with your music twin. they&rsquo;ve already{" "}
        <strong className="text-white">matched 150 MILLION</strong> music twins! get on the app now to find yours!!
      </p>

      <span className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-7 text-base text-[#0000FF] transition-transform group-hover:scale-[1.03]">
        <span>
          download <strong className="font-extrabold">EQUALS</strong>!
        </span>
      </span>

      <div className="mt-1 grid w-full grid-cols-3 gap-2 sm:gap-3">
        {SCREENSHOTS.map((shot) => (
          <Image
            key={shot.alt}
            src={shot.src}
            alt={shot.alt}
            sizes="(min-width: 640px) 170px, 30vw"
            placeholder="blur"
            className="h-auto w-full rounded-xl"
          />
        ))}
      </div>
    </a>
  );
}
