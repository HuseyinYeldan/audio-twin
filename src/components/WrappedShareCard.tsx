"use client";

import Link from "next/link";
import { useState } from "react";
import { APP_NAME, PLUS_PLAN_NAME, PLUS_PRICE_USD } from "@/lib/constants";
import { cityLabel, signLabel } from "@/lib/text";
import type { TasteRarity, TwinCard } from "@/lib/types";

interface Props {
  card: TwinCard;
  rarity?: TasteRarity;
  unlocked: boolean;
  checkoutHref?: string;
}

/**
 * Generates a crisp 1080x1920 (9:16) Wrapped-style "Looking for my audio twin"
 * Instagram Story / TikTok PNG right in the browser ($0 server cost).
 */
export function WrappedShareCard({ card, rarity, unlocked, checkoutHref = "/api/checkout/polar" }: Props) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  async function generateAndShare() {
    setBusy(true);
    setDone(null);
    try {
      const blob = await renderStoryPng(card, rarity);
      const file = new File([blob], "my-audio-twin-2026.png", { type: "image/png" });

      // Prefer native share sheet on mobile so users can tap Instagram Stories / TikTok directly.
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${APP_NAME} · Looking for my audio twin`,
            text: `Looking for my Spotify Wrapped 2026 audio twin on audio-twins.app 🎧`,
          });
          setDone("Shared ✓");
          return;
        } catch {
          // User closed share sheet — fall through to direct download.
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "my-audio-twin-2026.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDone("Saved 1080×1920 PNG ✓");
    } finally {
      setBusy(false);
      setTimeout(() => setDone(null), 3000);
    }
  }

  return (
    <div className="card flex w-full flex-col gap-3 p-5 text-left">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-white">9:16 Wrapped Story Card</span>
          <span className="text-xs text-white/70">
            High-res 1080×1920 PNG ready for Instagram Stories &amp; TikTok.
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-lime/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime">
          {unlocked ? "HD Ready" : "Plus"}
        </span>
      </div>

      {unlocked ? (
        <button
          type="button"
          onClick={generateAndShare}
          disabled={busy}
          className="pill pill-primary w-full text-sm disabled:opacity-50"
        >
          {busy ? "Rendering 1080×1920 card…" : done ?? "Download / Share 9:16 Story Card"}
        </button>
      ) : (
        <Link href={checkoutHref} className="pill pill-lime w-full text-sm font-extrabold">
          Unlock HD 9:16 Story Card · {PLUS_PLAN_NAME} ({PLUS_PRICE_USD}) →
        </Link>
      )}
    </div>
  );
}

async function renderStoryPng(card: TwinCard, rarity?: TasteRarity): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  // Base dark background
  ctx.fillStyle = "#0e0e0e";
  ctx.fillRect(0, 0, W, H);

  // Holographic radial glows matching TwinFinder's Wrapped aesthetic
  const glows: Array<[number, number, number, string]> = [
    [180, 320, 560, "rgba(255, 90, 95, 0.34)"],
    [900, 540, 560, "rgba(185, 166, 255, 0.30)"],
    [220, 1420, 620, "rgba(94, 230, 224, 0.25)"],
    [860, 1560, 520, "rgba(215, 245, 122, 0.18)"],
  ];
  for (const [x, y, r, color] of glows) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(14, 14, 14, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle top pill
  drawPill(ctx, W / 2, 160, "WRAPPED 2026  ·  AUDIO TWIN SEARCH", "rgba(215, 245, 122, 0.16)", "#d7f57a");

  // Interlocking Twin rings emblem
  ctx.save();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#ff5a5f";
  ctx.beginPath();
  ctx.arc(W / 2 - 42, 310, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#d7f57a";
  ctx.beginPath();
  ctx.arc(W / 2 + 42, 310, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Headline
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 76px system-ui, -apple-system, sans-serif";
  ctx.fillText("HAVE YOU SEEN", W / 2, 495);
  ctx.fillStyle = "#d7f57a";
  ctx.fillText("MY AUDIO TWIN?", W / 2, 585);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "500 32px system-ui, -apple-system, sans-serif";
  ctx.fillText("If these clues match you, let's connect.", W / 2, 650);

  // Main glass card
  const cx = 84;
  const cy = 720;
  const cw = W - 168;
  const ch = 770;
  roundRect(ctx, cx, cy, cw, ch, 40);
  ctx.fillStyle = "rgba(24, 24, 24, 0.86)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(215, 245, 122, 0.35)";
  ctx.stroke();

  ctx.textAlign = "left";
  let y = cy + 92;
  const left = cx + 64;
  const mid = cx + cw / 2 + 16;

  // Location
  drawField(ctx, left, y, "CLOSE TO", cityLabel(card.city), cw - 128, 52);
  y += 155;

  // Age + Star sign
  drawField(ctx, left, y, "AGE", String(card.age), cw / 2 - 80, 56);
  drawField(ctx, mid, y, "STAR SIGN", signLabel(card.sign), cw / 2 - 80, 56);
  y += 160;

  // Artist bridge
  if (card.artistA && card.artistB) {
    drawField(ctx, left, y, "WE BOTH HOP FROM", `${card.artistA} → ${card.artistB}`, cw - 128, 42);
    y += 145;
  }

  // Genre + Listening age
  if (card.genre) {
    drawField(ctx, left, y, "TOP GENRE", card.genre, cw / 2 - 80, 42);
  }
  if (card.listeningAgeDecade !== null) {
    drawField(ctx, card.genre ? mid : left, y, "LISTENING AGE", `${card.listeningAgeDecade}s`, cw / 2 - 80, 42);
  }

  // Footer CTA
  ctx.textAlign = "center";
  if (rarity && rarity.totalCards > 0) {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "500 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Join ${rarity.totalCards.toLocaleString()}+ listeners searching on`, W / 2, 1610);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "500 28px system-ui, -apple-system, sans-serif";
    ctx.fillText("Upload your Wrapped card to match on", W / 2, 1610);
  }

  drawPill(ctx, W / 2, 1700, "audio-twins.app", "#d7f57a", "#0e0e0e", 46, 52, 92);

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "500 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${APP_NAME} · Independent fan project · Not affiliated with Spotify`, W / 2, 1825);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))), "image/png");
  });
}

function drawField(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  value: string,
  maxWidth: number,
  size: number,
) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(label, x, y);

  ctx.fillStyle = "#d7f57a";
  ctx.font = `800 ${size}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(truncateText(ctx, value, maxWidth), x, y + size + 12);
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  bg: string,
  fg: string,
  fontSize = 24,
  padX = 34,
  height = 56,
) {
  ctx.save();
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
  const w = ctx.measureText(text).width + padX * 2;
  roundRect(ctx, cx - w / 2, cy - height / 2, w, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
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
