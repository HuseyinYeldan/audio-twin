/**
 * The page backdrop, after the Wrapped twin stories: a mostly dark page with a
 * green haze creeping in from the edges, a couple of small orange embers, and
 * heavy film grain on top. Gradients rather than
 * blurred shapes, so it's cheap to draw and never pokes past the screen edge.
 */
const HAZE = [
  // Green from the sides and the bottom.
  "radial-gradient(40% 38% at 4% 46%, rgb(62 142 65 / 0.62), transparent 72%)",
  "radial-gradient(34% 32% at 98% 38%, rgb(62 142 65 / 0.52), transparent 72%)",
  "radial-gradient(60% 30% at 50% 104%, rgb(62 142 65 / 0.42), transparent 72%)",
  // Small orange embers near the edges.
  "radial-gradient(14% 12% at 2% 24%, rgb(255 122 61 / 0.42), transparent 72%)",
  "radial-gradient(13% 11% at 96% 84%, rgb(255 122 61 / 0.34), transparent 72%)",
].join(", ");

export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink [contain:strict]">
      <div className="absolute -inset-[8%] animate-haze" style={{ backgroundImage: HAZE }} />
      {/* Keeps the middle, where the text is, dark. */}
      <div className="absolute inset-0 bg-[radial-gradient(48%_42%_at_50%_45%,rgb(14_14_14/0.7),transparent_100%)]" />
      {/* Heavy grain. Overlay barely touches near-black, so it roughs up the
          colours and leaves the dark middle mostly clean, like Wrapped. */}
      <div className="absolute inset-0 opacity-80 mix-blend-overlay [background-image:var(--grain)]" />
    </div>
  );
}
