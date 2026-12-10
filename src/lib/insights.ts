import { EDITIONS, filmsIn, scopeLabel } from "@/lib/data";
import { averageHex, family, type ColorFamily } from "@/lib/color";
import type { Festival, Film } from "@/types/film";

// Everything the home page says about the data is computed here, for one edition (year) or all of them
// (edition = null), so it stays true when the data changes. No numbers are written by hand in components.

export type Edition = number | null;

export const FESTIVALS: Festival[] = ["Cannes", "Venice", "Berlin", "San Sebastián", "Locarno"];
export const FESTIVAL_LABEL: Record<Festival, string> = {
  Cannes: "Cannes",
  Venice: "Venice",
  Berlin: "Berlinale",
  "San Sebastián": "San Sebastián",
  Locarno: "Locarno",
};

export const analysedIn = (e: Edition) => filmsIn(e).filter((f) => f.dataLevel !== "insufficient");

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const round = (v: number) => Math.round(v * 10) / 10;

export function keyNumbers(e: Edition) {
  const all = filmsIn(e);
  return [
    { value: all.length, label: "Films in competition" },
    e === null && EDITIONS.length > 1
      ? { value: FESTIVALS.length * EDITIONS.length, label: "Festival editions" }
      : { value: FESTIVALS.length, label: "Festivals" },
    { value: analysedIn(e).length, label: "Palettes analysed" },
    { value: all.reduce((n, f) => n + f.awards.length, 0), label: "Awards" },
  ];
}

export function festivalStats(e: Edition) {
  const analysed = analysedIn(e);
  return FESTIVALS.map((festival) => {
    const fs = analysed.filter((f) => f.festival === festival);
    return {
      festival,
      label: FESTIVAL_LABEL[festival],
      films: fs,
      total: filmsIn(e).filter((f) => f.festival === festival).length,
      brightness: round(median(fs.map((f) => f.avgBrightness!))),
      saturation: round(median(fs.map((f) => f.avgSaturation!))),
    };
  });
}

export const winnersIn = (e: Edition) => filmsIn(e).filter((f) => f.winner);

/** Awards per festival; films without enough images are left out (their palette can't be shown). */
export function awardsByFestival(e: Edition) {
  const pool = filmsIn(e);
  const groups = FESTIVALS.map((fe) => {
    const rows = pool
      .filter((f) => f.festival === fe && f.dataLevel !== "insufficient")
      .flatMap((f) => f.awards.map((a) => ({ film: f, ...a })));
    rows.sort((a, b) => b.film.edition - a.film.edition || a.rank - b.rank);
    return { festival: fe, label: FESTIVAL_LABEL[fe], rows };
  });
  const total = pool.reduce((n, f) => n + f.awards.length, 0);
  return { groups, total, shown: groups.reduce((n, g) => n + g.rows.length, 0) };
}

/** Share of palette area per color family, with a representative (average) color for each. */
export function colorFamilies(e: Edition) {
  const analysed = analysedIn(e);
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
      hex: acc[k].colors.length ? averageHex(acc[k].colors) : "#cccccc",
    })),
  };
}

export function coproductions(e: Edition) {
  const pool = filmsIn(e);
  const counts = new Map<string, number>();
  for (const f of pool) for (const c of f.countries) counts.set(c, (counts.get(c) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const multi = pool.filter((f) => f.countries.length > 1).length;
  return { top, multi, total: pool.length };
}

/** An insight states one finding; when `params` is set, it can configure the explorer. */
export interface Insight {
  title: string;
  body: string;
  params?: Record<string, string>;
}

export function insights(e: Edition): Insight[] {
  const analysed = analysedIn(e);
  if (analysed.length < 5) return [];
  const out: Insight[] = [];
  const label = scopeLabel(e);

  // Year over year, only when looking at every edition and each has enough films
  if (e === null && EDITIONS.length > 1) {
    const per = EDITIONS.map((y) => ({ y, fs: analysedIn(y) })).filter((p) => p.fs.length >= 10);
    if (per.length >= 2) {
      const [a, b] = [per[per.length - 2], per[per.length - 1]];
      const [la, lb] = [median(a.fs.map((f) => f.avgBrightness!)), median(b.fs.map((f) => f.avgBrightness!))];
      const [sa, sb] = [median(a.fs.map((f) => f.avgSaturation!)), median(b.fs.map((f) => f.avgSaturation!))];
      out.push({
        title: `${b.y} vs ${a.y}`,
        body: `Median brightness went from ${round(la)} to ${round(lb)} and saturation from ${round(sa)} to ${round(sb)}. ${
          Math.abs(lb - la) < 2 && Math.abs(sb - sa) < 2 ? "Year to year, the overall look barely moves." : "Compare both years on the chart."
        }`,
        params: { x: "saturation", y: "brightness", color: "year" },
      });
    }
  }

  const fam = colorFamilies(e);
  out.push({
    title: "Festival cinema runs warm",
    body: `In ${fam.leadWarm} of ${analysed.length} films the most characteristic color is warm: browns, ochres, reds. Cool blues and greens cover only ${fam.parts.find((p) => p.key === "cool")!.pct}% of all palettes.`,
  });
  const bySat = [...analysed].sort((a, b) => b.avgSaturation! - a.avgSaturation!);
  const muted = analysed.filter((f) => f.avgSaturation! < 20).length;
  out.push({
    title: "Muted, not vivid",
    body: `${muted} of ${analysed.length} films score under 20 on a 0–100 saturation scale. The most vivid, ${bySat[0].title}, only reaches ${bySat[0].avgSaturation}.`,
    params: { x: "saturation", y: "brightness", film: bySat[0].id },
  });
  const bw = analysed.filter((f) => f.avgSaturation! < 2);
  if (bw.length > 0) {
    const names = bw.map((f) => f.title);
    out.push({
      title: "Black and white is back",
      body: `${names.length > 2 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(" and ")} sit${bw.length === 1 ? "s" : ""} at the far left of the chart: no color at all.`,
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
  const w = winnersIn(e).filter((f) => f.dataLevel !== "insufficient");
  if (w.length >= 3) {
    const wl = w.map((f) => f.avgBrightness!);
    out.push({
      title: "Winners don’t share a look",
      body: `The ${w.length} top-prize winners range from ${Math.min(...wl)} to ${Math.max(...wl)} in brightness, spread across the chart rather than clustered.`,
      params: { x: "saturation", y: "brightness", color: "winner" },
    });
  }
  const cp = coproductions(e);
  if (cp.top.length >= 3) {
    out.push({
      title: `${cp.top[0][0]} is everywhere`,
      body: `${cp.top[0][0]} co-produced ${cp.top[0][1]} of the ${cp.total} films in the ${label} competitions, followed by ${cp.top[1][0]} (${cp.top[1][1]}) and ${cp.top[2][0]} (${cp.top[2][1]}). ${cp.multi} films had more than one producing country.`,
      params: { x: "saturation", y: "brightness", country: cp.top[0][0] },
    });
  }
  return out;
}

/** Palette for the hero: the Palme d'Or of the latest edition in scope that has one. */
export function heroFilm(e: Edition): Film | undefined {
  const ws = winnersIn(e).filter((f) => f.palette.length > 0).sort((a, b) => b.edition - a.edition);
  return ws.find((f) => f.festival === "Cannes") ?? ws[0];
}

/** Films that illustrate the scales in "How to read". */
export function scaleExamples(e: Edition) {
  const analysed = analysedIn(e);
  const byL = [...analysed].sort((a, b) => a.avgBrightness! - b.avgBrightness!);
  const byS = [...analysed].sort((a, b) => a.avgSaturation! - b.avgSaturation!);
  return { darkest: byL[0], brightest: byL.at(-1)!, leastSaturated: byS[0], mostSaturated: byS.at(-1)! };
}

/** Share of the same edition's analysed films with a lower value (0–100). */
export function percentile(f: Film, value: (x: Film) => number | null): number | null {
  const v = value(f);
  if (v === null) return null;
  const vals = analysedIn(f.edition).map(value).filter((x): x is number => x !== null);
  return vals.length ? Math.round((vals.filter((x) => x < v).length / vals.length) * 100) : null;
}
