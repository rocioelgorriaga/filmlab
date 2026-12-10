import { films } from "@/lib/data";
import { averageHex, family, type ColorFamily } from "@/lib/color";
import type { Festival, Film } from "@/types/film";

// Everything the home page says about the data is computed here, so it stays true when the data changes.

export const FESTIVALS: Festival[] = ["Cannes", "Venice", "Berlin", "San Sebastián", "Locarno"];
export const FESTIVAL_LABEL: Record<Festival, string> = {
  Cannes: "Cannes",
  Venice: "Venice",
  Berlin: "Berlinale",
  "San Sebastián": "San Sebastián",
  Locarno: "Locarno",
};

export const analysed = films.filter((f) => f.dataLevel !== "insufficient");

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const round = (v: number) => Math.round(v * 10) / 10;

export function keyNumbers() {
  return [
    { value: films.length, label: "films in competition" },
    { value: FESTIVALS.length, label: "festivals" },
    { value: analysed.length, label: "palettes analysed" },
    { value: films.reduce((n, f) => n + f.awards.length, 0), label: "awards" },
  ];
}

export function festivalStats() {
  return FESTIVALS.map((festival) => {
    const fs = analysed.filter((f) => f.festival === festival);
    return {
      festival,
      label: FESTIVAL_LABEL[festival],
      films: fs,
      total: films.filter((f) => f.festival === festival).length,
      brightness: round(median(fs.map((f) => f.avgBrightness!))),
      saturation: round(median(fs.map((f) => f.avgSaturation!))),
    };
  });
}

export const winners = FESTIVALS.map((fe) => films.find((f) => f.festival === fe && f.winner)).filter(
  (f): f is Film => Boolean(f),
);

export function awardsByFestival() {
  return FESTIVALS.map((fe) => {
    const rows = films
      .filter((f) => f.festival === fe)
      .flatMap((f) => f.awards.map((a) => ({ film: f, ...a })));
    rows.sort((a, b) => a.rank - b.rank);
    return { festival: fe, label: FESTIVAL_LABEL[fe], rows };
  });
}

/** Share of palette area per color family, with a representative (average) color for each. */
export function colorFamilies() {
  const acc: Record<ColorFamily, { share: number; colors: { hex: string; weight: number }[] }> = {
    warm: { share: 0, colors: [] },
    neutral: { share: 0, colors: [] },
    cool: { share: 0, colors: [] },
  };
  let total = 0;
  for (const f of analysed)
    for (const c of f.palette) {
      const k = family(c.hex);
      acc[k].share += c.share;
      acc[k].colors.push({ hex: c.hex, weight: c.share });
      total += c.share;
    }
  const leadWarm = analysed.filter((f) => f.palette[0] && family(f.palette[0].hex) === "warm").length;
  return {
    leadWarm,
    parts: (["warm", "neutral", "cool"] as ColorFamily[]).map((k) => ({
      key: k,
      label: k === "warm" ? "Warm" : k === "cool" ? "Cool" : "Neutral",
      pct: Math.round((acc[k].share / (total || 1)) * 100),
      hex: averageHex(acc[k].colors),
    })),
  };
}

export function coproductions() {
  const counts = new Map<string, number>();
  for (const f of films) for (const c of f.countries) counts.set(c, (counts.get(c) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const multi = films.filter((f) => f.countries.length > 1).length;
  return { top, multi, total: films.length };
}

/** An insight states one finding; when `params` is set, it can configure the explorer. */
export interface Insight {
  title: string;
  body: string;
  params?: Record<string, string>;
}

export function insights(): Insight[] {
  const out: Insight[] = [];
  const fam = colorFamilies();
  out.push({
    title: "Festival cinema runs warm",
    body: `In ${fam.leadWarm} of ${analysed.length} films the most characteristic color is warm: browns, ochres, reds. Cool blues and greens cover only ${fam.parts.find((p) => p.key === "cool")!.pct}% of all palettes.`,
  });
  const muted = analysed.filter((f) => (f.avgSaturation ?? 99) < 20).length;
  out.push({
    title: "Muted, not vivid",
    body: `${muted} of ${analysed.length} films score under 20 on a 0–100 saturation scale. The most vivid, ${[...analysed].sort((a, b) => b.avgSaturation! - a.avgSaturation!)[0].title}, only reaches ${[...analysed].sort((a, b) => b.avgSaturation! - a.avgSaturation!)[0].avgSaturation}.`,
    params: { x: "saturation", y: "brightness", film: [...analysed].sort((a, b) => b.avgSaturation! - a.avgSaturation!)[0].id },
  });
  const bw = analysed.filter((f) => (f.avgSaturation ?? 99) < 2);
  if (bw.length > 0) {
    out.push({
      title: "Black and white is back",
      body: `${bw.map((f) => f.title).join(" and ")} sit${bw.length === 1 ? "s" : ""} at the far left of the chart: no color at all.`,
      params: { x: "saturation", y: "brightness", film: bw[0].id },
    });
  }
  const byLight = [...analysed].sort((a, b) => b.avgBrightness! - a.avgBrightness!);
  const [brightest, darkest] = [byLight[0], byLight[byLight.length - 1]];
  out.push({
    title: "The brightest and the darkest",
    body: `${brightest.title} (${brightest.avgBrightness}) is ${(brightest.avgBrightness! / darkest.avgBrightness!).toFixed(1)} times as bright as ${darkest.title} (${darkest.avgBrightness}).`,
    params: { x: "saturation", y: "brightness", film: brightest.id },
  });
  const w = winners.filter((f) => f.dataLevel !== "insufficient");
  if (w.length >= 3) {
    const wl = w.map((f) => f.avgBrightness!);
    out.push({
      title: "Winners don’t share a look",
      body: `The ${w.length} top-prize winners range from ${Math.min(...wl)} to ${Math.max(...wl)} in brightness, spread across the chart rather than clustered.`,
      params: { x: "saturation", y: "brightness", color: "winner" },
    });
  }
  const cp = coproductions();
  out.push({
    title: `${cp.top[0][0]} is everywhere`,
    body: `${cp.top[0][0]} co-produced ${cp.top[0][1]} of the ${cp.total} films in competition, followed by ${cp.top[1][0]} (${cp.top[1][1]}) and ${cp.top[2][0]} (${cp.top[2][1]}). ${cp.multi} films had more than one producing country.`,
  });
  return out;
}

export function heroFilm(): Film | undefined {
  return winners.find((f) => f.festival === "Cannes" && f.palette.length > 0) ?? winners.find((f) => f.palette.length > 0);
}

/** Films that illustrate the scales in "How to read". */
export function scaleExamples() {
  const byL = [...analysed].sort((a, b) => a.avgBrightness! - b.avgBrightness!);
  const byS = [...analysed].sort((a, b) => a.avgSaturation! - b.avgSaturation!);
  return {
    darkest: byL[0],
    brightest: byL[byL.length - 1],
    leastSaturated: byS[0],
    mostSaturated: byS[byS.length - 1],
  };
}

/** Percentile of a film within the analysed films for a metric (share of films with a lower value). */
export function percentile(f: Film, value: (x: Film) => number | null): number | null {
  const v = value(f);
  if (v === null) return null;
  const vals = analysed.map(value).filter((x): x is number => x !== null);
  return Math.round((vals.filter((x) => x < v).length / vals.length) * 100);
}
