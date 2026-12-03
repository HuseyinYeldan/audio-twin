import { useId } from "react";

/** Example clues, like the ones on a Wrapped twin card. Purely illustrative. */
const CLUES = [
  { label: "Age", value: "24", className: "left-[-24%] top-[4%] [animation-delay:-1s]" },
  { label: "Sign", value: "Leo", className: "right-[-22%] top-[0%] [animation-delay:-3s]" },
  { label: "City", value: "Istanbul", className: "bottom-[6%] left-[-30%] [animation-delay:-5s]" },
  { label: "Since", value: "2016", className: "bottom-[2%] right-[-26%] [animation-delay:-2s]" },
];

const BARS = [0.45, 0.8, 1, 0.7, 0.4];

/**
 * The hero picture: the logo's two rings, big, sliding into each other, with a
 * soundwave lighting up where they overlap. Two people, one sound.
 */
export function TwinRings() {
  const id = useId();
  return (
    <div className="relative aspect-[1.46] w-[min(64vw,18.5rem)]" aria-hidden>
      {/* Soft light behind the overlap. */}
      <div className="absolute left-1/2 top-1/2 size-[55%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-moss/30 blur-3xl" />

      <Ring
        className="absolute left-0 top-0 h-full animate-twin-left drop-shadow-[0_6px_24px_rgb(255_90_95/0.3)]"
        gradientId={`${id}-a`}
        from="#FF5A5F"
        to="#B9A6FF"
      />
      <Ring
        className="absolute right-0 top-0 h-full animate-twin-right drop-shadow-[0_6px_24px_rgb(94_230_224/0.28)]"
        gradientId={`${id}-b`}
        from="#5EE6E0"
        to="#D7F57A"
        flip
      />

      {/* Soundwave in the overlap. */}
      <div className="absolute inset-0 flex animate-spark items-center justify-center gap-[3.5%]">
        {BARS.map((h, i) => (
          <span
            key={i}
            className="w-[3%] origin-center animate-eq rounded-full bg-white shadow-[0_0_18px_rgb(215_245_122/0.7)]"
            style={{ height: `${h * 34}%`, animationDelay: `${i * -0.23}s` }}
          />
        ))}
      </div>

      {CLUES.map((c) => (
        <span
          key={c.label}
          className={`absolute hidden animate-float items-baseline gap-1.5 rounded-full border border-white/15 bg-ink/70 px-3 py-1.5 text-xs shadow-[0_6px_20px_rgb(0_0_0/0.35)] backdrop-blur-md sm:inline-flex ${c.className}`}
        >
          <span className="text-white/60">{c.label}</span>
          <span className="value text-sm">{c.value}</span>
        </span>
      ))}
    </div>
  );
}

function Ring({
  className,
  gradientId,
  from,
  to,
  flip,
}: {
  className: string;
  gradientId: string;
  from: string;
  to: string;
  flip?: boolean;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none">
      <defs>
        <linearGradient id={gradientId} x1={flip ? "100" : "0"} y1="0" x2={flip ? "0" : "100"} y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="46" stroke={`url(#${gradientId})`} strokeWidth="5" />
    </svg>
  );
}
