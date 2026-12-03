"use client";

import { useEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/constants";
import { cityLabel, signLabel } from "@/lib/text";
import type { TasteRarity, TwinCard } from "@/lib/types";

interface Props {
  card: TwinCard;
  rarity?: TasteRarity;
}

const FILE_NAME = "my-audio-twin-2026.jpg";

/**
 * A 1080x1920 (9:16) "Have you seen my audio twin?" story card for Instagram
 * Stories / TikTok, drawn in the browser ($0 server cost). Tapping opens a
 * preview first, so people see what they're about to share.
 */
export function WrappedShareCard({ card, rarity }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // Free the image's memory when it's replaced or the component goes away.
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function open() {
    setNote(null);
    setError(false);
    dialogRef.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    if (canvas) return; // Already drawn: the card doesn't change while the page is open.
    try {
      // Drawing takes milliseconds; encoding a grainy 1080x1920 image takes
      // seconds on a slow phone. So show the drawn canvas right away and get
      // the file ready behind it.
      const drawn = await renderStoryCanvas(card, rarity);
      setCanvas(drawn);
      const blob = await new Promise<Blob>((resolve, reject) =>
        drawn.toBlob((b) => (b ? resolve(b) : reject(new Error("Image encoding failed"))), "image/jpeg", 0.92),
      );
      const f = new File([blob], FILE_NAME, { type: "image/jpeg" });
      setFile(f);
      setUrl(URL.createObjectURL(blob));
      setCanShareFiles(typeof navigator.canShare === "function" && navigator.canShare({ files: [f] }));
    } catch {
      setError(true);
    }
  }

  function close() {
    dialogRef.current?.close();
  }

  async function share() {
    if (!file) return;
    try {
      await navigator.share({
        files: [file],
        title: `${APP_NAME} · Have you seen my audio twin?`,
        text: "Looking for my Spotify Wrapped 2026 audio twin on audio-twins.app 🎧",
      });
      setNote("Shared ✓");
    } catch (e) {
      // Closing the share sheet is a choice, not a failure: stay on the preview.
      if (e instanceof DOMException && e.name === "AbortError") return;
      save();
    }
  }

  function save() {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setNote("Saved to your downloads ✓");
  }

  return (
    <div className="card flex w-full flex-col gap-3 p-5 text-left">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-white">9:16 Wrapped Story Card</span>
          <span className="text-xs text-white/70">
            A 1080×1920 image for Instagram Stories &amp; TikTok. See it before you share.
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime">
          Free
        </span>
      </div>

      <button type="button" onClick={open} className="pill pill-secondary w-full text-sm">
        Preview my story card
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Your 9:16 story card"
        onClose={() => {
          document.documentElement.style.overflow = "";
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close(); // Tap outside the card to close.
        }}
        className="m-auto max-h-none max-w-none bg-transparent p-4 text-white backdrop:bg-black/85 backdrop:backdrop-blur-sm open:flex open:animate-rise"
      >
        <div className="flex w-[min(86vw,22rem)] flex-col items-center gap-4">
          <div className="relative aspect-[9/16] h-[min(64dvh,39rem)] max-w-full overflow-hidden rounded-2xl border border-white/15 bg-ink shadow-[0_24px_80px_-12px_rgb(62_142_65/0.55)]">
            {url ? (
              // A blob: URL drawn in the browser; next/image has nothing to optimise here.
              // An <img> (not the canvas) so phones can press and hold to save it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="Your story card: Have you seen my audio twin?" className="size-full object-contain" />
            ) : canvas ? (
              <div
                role="img"
                aria-label="Your story card: Have you seen my audio twin?"
                className="size-full [&>canvas]:size-full"
                ref={(el) => {
                  if (el && !el.contains(canvas)) el.replaceChildren(canvas);
                }}
              />
            ) : (
              <div className="grid size-full place-items-center px-6 text-center text-sm text-white/70">
                {error ? "Couldn't draw the card. Close this and try again." : "Drawing your card…"}
              </div>
            )}
          </div>

          <div className="flex w-full flex-col gap-2">
            {canShareFiles && (
              <button type="button" onClick={share} disabled={!file} className="pill pill-lime w-full">
                {file ? "Share" : "Getting it ready…"}
              </button>
            )}
            <button
              type="button"
              onClick={save}
              disabled={!url}
              className={`pill w-full ${canShareFiles ? "pill-secondary relative bg-ink" : "pill-lime"}`}
            >
              {url || canShareFiles ? "Save image" : "Getting it ready…"}
            </button>
            <button type="button" onClick={close} className="pill pill-ghost w-full">
              Close
            </button>
          </div>

          <p aria-live="polite" className="min-h-4 text-center text-xs text-white/60">
            {error && canvas
              ? "Couldn't get the image ready. Close this and try again."
              : (note ?? (url && !canShareFiles ? "On a phone, you can also press and hold the card to save it." : ""))}
          </p>
        </div>
      </dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Drawing                                                                   */
/* ------------------------------------------------------------------------ */

const W = 1080;
const H = 1920;
const INK = "#0e0e0e";
const LIME = "#d7f57a";

interface Fonts {
  display: string;
  body: string;
}

/**
 * Canvas text doesn't wait for webfonts, and next/font gives the families
 * generated names. So read the real stacks from the CSS variables the layout
 * sets, and load every weight we draw with before drawing.
 */
async function loadFonts(sample: string): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-unbounded").trim() || "sans-serif";
  const body = css.getPropertyValue("--font-dm-sans").trim() || "sans-serif";
  const loads = [
    ...["600", "700", "800"].map((w) => document.fonts.load(`${w} 64px ${display}`, sample)),
    ...["500", "700"].map((w) => document.fonts.load(`${w} 32px ${body}`, sample)),
  ];
  await Promise.allSettled(loads);
  return { display: `${display}, sans-serif`, body: `${body}, sans-serif` };
}

interface Field {
  label: string;
  value: string;
}

function clueRows(card: TwinCard): Field[][] {
  const rows: Field[][] = [
    [{ label: "Close to", value: cityLabel(card.city) }],
    [
      { label: "Age", value: String(card.age) },
      { label: "Star sign", value: signLabel(card.sign) },
    ],
  ];
  if (card.artistA && card.artistB) {
    rows.push([{ label: "We both hop from", value: `${card.artistA} → ${card.artistB}` }]);
  }
  const taste: Field[] = [];
  if (card.genre) taste.push({ label: "Top genre", value: card.genre });
  if (card.listeningAgeDecade !== null) taste.push({ label: "Listening age", value: `${card.listeningAgeDecade}s` });
  if (taste.length) rows.push(taste);
  if (card.songTitle) {
    rows.push([{ label: "On repeat", value: card.songArtist ? `${card.songTitle} · ${card.songArtist}` : card.songTitle }]);
  }
  return rows;
}

async function renderStoryCanvas(card: TwinCard, rarity?: TasteRarity): Promise<HTMLCanvasElement> {
  const rows = clueRows(card);
  const sample = rows.flat().map((f) => f.value).join(" ") + " HAVE YOU SEEN MY AUDIO TWIN? audio-twins.app 0123456789";
  const fonts = await loadFonts(sample);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  drawBackdrop(ctx);
  drawRings(ctx, W / 2, 330);

  // Kicker
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = `600 26px ${fonts.display}`;
  setSpacing(ctx, "6px");
  ctx.fillText("WRAPPED 2026 · AUDIO TWIN SEARCH", W / 2, 128);
  setSpacing(ctx, "0px");

  // Headline
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 84px ${fonts.display}`;
  setSpacing(ctx, "-2px");
  ctx.fillText("Have you seen", W / 2, 600);
  ctx.fillStyle = LIME;
  ctx.fillText("my audio twin?", W / 2, 700);
  setSpacing(ctx, "0px");

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `500 34px ${fonts.body}`;
  ctx.fillText("If these clues sound like you, come find me.", W / 2, 770);

  // Clues panel
  const px = 80;
  const pw = W - px * 2;
  const rowH = rows.length >= 5 ? 128 : 146;
  const pad = 56;
  const ph = pad * 2 + rows.length * rowH - 34;
  // Sit the panel in the middle of the room between the subline and the footer.
  const py = 820 + Math.max(0, (1570 - 820 - ph) / 2);
  roundRect(ctx, px, py, pw, ph, 44);
  ctx.fillStyle = "rgba(14,14,14,0.78)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(215,245,122,0.32)";
  ctx.stroke();

  ctx.textAlign = "left";
  const inner = pw - pad * 2;
  const colGap = 40;
  rows.forEach((row, i) => {
    const y = py + pad + i * rowH;
    const colW = row.length === 1 ? inner : (inner - colGap) / 2;
    row.forEach((f, j) => drawField(ctx, fonts, px + pad + j * (colW + colGap), y, f, colW));
    if (i < rows.length - 1) {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(px + pad, y + rowH - 22, inner, 2);
    }
  });

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `500 32px ${fonts.body}`;
  const invite =
    rarity && rarity.totalCards > 0
      ? `Join ${rarity.totalCards.toLocaleString("en-US")}+ listeners looking on`
      : "Upload your Wrapped twin card on";
  ctx.fillText(invite, W / 2, 1640);
  drawPill(ctx, W / 2, 1724, "audio-twins.app", fonts.display);

  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.font = `500 24px ${fonts.body}`;
  ctx.fillText(`${APP_NAME} · Independent fan project · Not affiliated with Spotify`, W / 2, 1852);

  drawGrain(ctx);
  return canvas;
}

/** The site's backdrop (Background.tsx): dark, green haze from the edges, orange embers. */
function drawBackdrop(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  // Same gradients as the page, as fractions of the card: [x, y, rx, ry, colour].
  const haze: Array<[number, number, number, number, string]> = [
    [0.04, 0.46, 0.5, 0.36, "rgba(62,142,65,0.66)"],
    [0.98, 0.36, 0.44, 0.3, "rgba(62,142,65,0.56)"],
    [0.5, 1.04, 0.8, 0.26, "rgba(62,142,65,0.5)"],
    [0.5, -0.04, 0.7, 0.16, "rgba(62,142,65,0.32)"],
    [0.02, 0.2, 0.2, 0.1, "rgba(255,122,61,0.46)"],
    [0.98, 0.95, 0.18, 0.09, "rgba(255,122,61,0.38)"],
  ];
  for (const [x, y, rx, ry, color] of haze) glow(ctx, x * W, y * H, rx * W, ry * H, color, 0.72);
  // Keep the middle, where the text sits, dark.
  glow(ctx, W / 2, H * 0.5, W * 0.56, H * 0.4, "rgba(14,14,14,0.65)", 1);
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, stop: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(stop, color.replace(/[\d.]+\)$/, "0)"));
  ctx.fillStyle = g;
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
}

/** The logo's two rings, overlapping, with a soundwave where they meet (TwinRings.tsx). */
function drawRings(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 120;
  const offset = 78;
  glow(ctx, cx, cy, 220, 200, "rgba(62,142,65,0.55)", 1);

  const ring = (x: number, from: string, to: string, flip: boolean) => {
    const g = ctx.createLinearGradient(flip ? x + r : x - r, cy - r, flip ? x - r : x + r, cy + r);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    ctx.save();
    ctx.shadowColor = from;
    ctx.shadowBlur = 36;
    ctx.lineWidth = 13;
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  ring(cx - offset, "#ff5a5f", "#b9a6ff", false);
  ring(cx + offset, "#5ee6e0", "#d7f57a", true);

  const bars = [0.45, 0.8, 1, 0.7, 0.4];
  const bw = 11;
  const gap = 10;
  const total = bars.length * bw + (bars.length - 1) * gap;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(215,245,122,0.8)";
  ctx.shadowBlur = 22;
  bars.forEach((h, i) => {
    const bh = h * 92;
    roundRect(ctx, cx - total / 2 + i * (bw + gap), cy - bh / 2, bw, bh, bw / 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawField(ctx: CanvasRenderingContext2D, fonts: Fonts, x: number, y: number, f: Field, maxWidth: number) {
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `700 24px ${fonts.body}`;
  setSpacing(ctx, "3px");
  ctx.fillText(f.label.toUpperCase(), x, y);
  setSpacing(ctx, "0px");

  // Shrink long values to fit before cutting them short.
  ctx.fillStyle = LIME;
  let size = 52;
  ctx.font = `700 ${size}px ${fonts.display}`;
  while (size > 32 && ctx.measureText(f.value).width > maxWidth) {
    size -= 2;
    ctx.font = `700 ${size}px ${fonts.display}`;
  }
  ctx.fillText(truncateText(ctx, f.value, maxWidth), x, y + 40 + (52 - size) / 2);
  ctx.textBaseline = "alphabetic";
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

function drawPill(ctx: CanvasRenderingContext2D, cx: number, cy: number, text: string, font: string) {
  ctx.save();
  ctx.font = `800 46px ${font}`;
  const w = ctx.measureText(text).width + 112;
  const h = 104;
  ctx.shadowColor = "rgba(215,245,122,0.5)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = LIME;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.font = `800 46px ${font}`;
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 2);
  ctx.restore();
}

/** Film grain like the page's: high-contrast noise, overlaid so the dark middle stays clean. */
function drawGrain(ctx: CanvasRenderingContext2D) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const t = tile.getContext("2d");
  if (!t) return;
  const img = t.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  t.putImageData(img, 0, 0);
  const pattern = ctx.createPattern(tile, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function setSpacing(ctx: CanvasRenderingContext2D, value: string) {
  // Not in every browser yet; where it's missing, text just keeps normal spacing.
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
