// Small color helpers shared by the home sections (same CIE Lab as the ETL).
export function hexToLab(hex: string): [number, number, number] {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

export type ColorFamily = "warm" | "cool" | "neutral";

/** Neutral below chroma 10; otherwise warm (reds, oranges, yellows, browns) or cool (greens, blues). */
export function family(hex: string): ColorFamily {
  const [, a, b] = hexToLab(hex);
  if (Math.hypot(a, b) < 10) return "neutral";
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return h < 100 || h > 300 ? "warm" : "cool";
}

export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function averageHex(hexes: { hex: string; weight: number }[]): string {
  const tot = hexes.reduce((n, h) => n + h.weight, 0) || 1;
  const ch = [1, 3, 5].map((i) =>
    Math.round(hexes.reduce((n, h) => n + parseInt(h.hex.slice(i, i + 2), 16) * h.weight, 0) / tot),
  );
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}
