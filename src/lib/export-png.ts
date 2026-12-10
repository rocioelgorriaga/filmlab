"use client";

import type { Film } from "@/types/film";

// PNG export with the filmlab brand (PRD 4.3). Drawn on a canvas in the browser:
// no server, no extra dependency. Only derived data is drawn (colors, numbers), never images.

const INK = "#14213d";
const INK_SOFT = "#4a5670";
const PAPER = "#eef1f4";
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const SCALE = 2; // retina-sharp output

function download(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}

function slugify(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function canvasOf(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w * SCALE;
  c.height = h * SCALE;
  const ctx = c.getContext("2d")!;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  return { c, ctx };
}

function footer(ctx: CanvasRenderingContext2D, w: number, h: number, note: string) {
  ctx.fillStyle = INK;
  ctx.font = `600 22px ${SERIF}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("filmlab", 48, h - 36);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `13px ${SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(note, w - 48, h - 38);
  ctx.textAlign = "left";
}

/** Shareable card for one film: title, facts and its palette. 1200x630 (social preview size). */
export function exportPaletteCard(film: Film) {
  const W = 1200, H = 630;
  const { c, ctx } = canvasOf(W, H);
  ctx.fillStyle = INK;
  ctx.font = `500 56px ${SERIF}`;
  ctx.fillText(film.title, 48, 104, W - 96);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `22px ${SANS}`;
  const facts = [film.director, film.country, film.runtimeMin ? `${film.runtimeMin} min` : ""].filter(Boolean).join(" · ");
  ctx.fillText(facts, 48, 146, W - 96);
  ctx.fillText(`${film.festival} ${film.edition}, official competition${film.winner ? " · main prize" : ""}`, 48, 178, W - 96);

  // palette bar
  const x0 = 48, y0 = 220, bw = W - 96, bh = 240;
  const total = film.palette.reduce((n, p) => n + p.share, 0) || 1;
  let x = x0;
  film.palette.forEach((p) => {
    const w = (p.share / total) * bw;
    ctx.fillStyle = p.hex;
    ctx.fillRect(x, y0, w, bh);
    x += w;
  });
  ctx.fillStyle = INK_SOFT;
  ctx.font = `16px ${SANS}`;
  x = x0;
  film.palette.forEach((p) => {
    const w = (p.share / total) * bw;
    if (w > 70) ctx.fillText(p.hex, x, y0 + bh + 28);
    x += w;
  });
  const stats = [
    film.avgBrightness !== null ? `Brightness ${film.avgBrightness}` : "",
    film.avgSaturation !== null ? `Saturation ${film.avgSaturation}` : "",
  ].filter(Boolean).join("   ");
  ctx.fillText(stats, x0, y0 + bh + 60);
  footer(ctx, W, H, "Characteristic colors · data: TMDB");
  download(c, `filmlab-${slugify(film.title)}.png`);
}

/** The explorer chart as it is on screen, with its title, legend and the brand. */
export async function exportChart(svg: SVGSVGElement, title: string, subtitle: string, legend: { label: string; color: string }[]) {
  const rect = svg.getBoundingClientRect();
  const W = Math.max(900, Math.round(rect.width) + 96);
  const top = 130;
  const H = top + Math.round(rect.height) + 90;
  const { c, ctx } = canvasOf(W, H);

  ctx.fillStyle = INK;
  ctx.font = `500 34px ${SERIF}`;
  ctx.fillText(title, 48, 64, W - 96);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `15px ${SANS}`;
  ctx.fillText(subtitle, 48, 92, W - 96);
  let lx = 48;
  legend.forEach((l) => {
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.arc(lx + 5, 114, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK_SOFT;
    ctx.fillText(l.label, lx + 16, 119);
    lx += 16 + ctx.measureText(l.label).width + 24;
  });

  // white chart panel + the SVG itself
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(48, top, rect.width, rect.height);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(rect.width));
  clone.setAttribute("height", String(rect.height));
  clone.setAttribute("style", `font-family: ${SANS}`);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 48, top, rect.width, rect.height);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = reject;
    img.src = url;
  });
  footer(ctx, W, H, "filmlab-app.vercel.app · data: TMDB");
  download(c, `filmlab-${slugify(title)}.png`);
}
