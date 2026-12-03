/**
 * The logo mark as a standalone SVG string, for generated images (share card,
 * app icons) that can't render the React component. Keep it in step with
 * components/Logo.tsx.
 */
export function logoSvg(background?: string): string {
  const bg = background ? `<rect width="48" height="48" rx="10" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">${bg}<defs><linearGradient id="a" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FF5A5F"/><stop offset="1" stop-color="#B9A6FF"/></linearGradient><linearGradient id="b" x1="48" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5EE6E0"/><stop offset="1" stop-color="#D7F57A"/></linearGradient></defs><circle cx="18" cy="24" r="13" stroke="url(#a)" stroke-width="3.5"/><circle cx="30" cy="24" r="13" stroke="url(#b)" stroke-width="3.5"/><path d="M20 24v0M22.5 20.5v7M25.5 18.5v11M28 24v0" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}

export function logoDataUri(background?: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(logoSvg(background)).toString("base64")}`;
}
