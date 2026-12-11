import { EDITIONS, filmsIn, scopeLabel } from "@/lib/data";
import { averageHex, family, type ColorFamily } from "@/lib/color";
import { festivalLabel, festivalsOf, festivalSentence, hostLanguages, topPrize } from "@/lib/festivals";
import type { Festival, Film } from "@/types/film";

// Everything the home page says about the data is computed here, for one edition (year) or all of them
// (edition = null), so it stays true when the data changes. No numbers are written by hand in components.

export type Edition = number | null;

/** Festivals present in the scope (an open list: new seed files add festivals). */
export const festivalsIn = (e: Edition): Festival[] => festivalsOf(filmsIn(e));
/** "Cannes, Venice, the Berlinale, San Sebastián and Locarno" for the scope. */
export const festivalsSentence = (e: Edition) => festivalSentence(festivalsIn(e));

export const analysedIn = (e: Edition) => filmsIn(e).filter((f) => f.dataLevel !== "insufficient");

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const round = (v: number) => Math.round(v * 10) / 10;

/** 112 → "1 h 52" */
export function hm(min: number): string {
  const m = Math.round(min);
  return `${Math.floor(m / 60)}\u00a0h\u00a0${String(m % 60).padStart(2, "0")}`;
}

export function keyNumbers(e: Edition) {
  const all = filmsIn(e);
  const editions = new Set(all.map((f) => `${f.festival}-${f.edition}`)).size;
  const fests = festivalsIn(e).length;
  return [
    // A film shown at two festivals (e.g. Cannes and New York) counts once here.
    { value: String(new Set(all.map((f) => f.tmdbId ?? f.id)).size), label: "Films" },
    editions > fests ? { value: String(editions), label: "Festival editions" } : { value: String(fests), label: "Festivals" },
    { value: String(languagesIn(all).length), label: "Languages" },
    { value: hm(median(runtimes(all))), label: "Median length" },
  ];
}

// ---------- Length ----------

const runtimes = (fs: Film[]) => fs.map((f) => f.runtimeMin).filter((v): v is number => v !== null && v > 0);
export const LONG = 120;

export function lengthStats(e: Edition) {
  const pool = filmsIn(e).filter((f) => f.runtimeMin);
  const rows = festivalsIn(e).map((festival) => {
    const fs = pool.filter((f) => f.festival === festival);
    const r = runtimes(fs);
    return {
      festival,
      label: festivalLabel(festival),
      films: fs,
      median: median(r),
      long: r.filter((v) => v >= LONG).length,
    };
  });
  const sorted = [...pool].sort((a, b) => b.runtimeMin! - a.runtimeMin!);
  const winners = pool.filter((f) => f.winner);
  const others = pool.filter((f) => !f.winner);
  return {
    rows,
    all: pool,
    median: median(runtimes(pool)),
    long: pool.filter((f) => f.runtimeMin! >= LONG).length,
    longest: sorted[0],
    shortest: sorted.at(-1),
    winnersMedian: winners.length >= 3 ? median(runtimes(winners)) : null,
    othersMedian: median(runtimes(others)),
    winners: winners.length,
  };
}

// ---------- Language ----------

export const languagesIn = (fs: Film[]) => [...new Set(fs.map((f) => f.language).filter((l): l is string => Boolean(l)))];

export type LanguageGroup = "host" | "english" | "other";
/** The three groups of the language chapter: host country's language, English, any other. */
export function languageGroup(f: Film): LanguageGroup | null {
  if (!f.language) return null;
  if (hostLanguages(f.festival).includes(f.language)) return "host";
  return f.language === "English" ? "english" : "other";
}

export function languageStats(e: Edition) {
  const pool = filmsIn(e).filter((f) => f.language);
  const count = (fs: Film[]) => {
    const n = new Map<string, number>();
    fs.forEach((f) => n.set(f.language!, (n.get(f.language!) ?? 0) + 1));
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const rows = festivalsIn(e).map((festival) => {
    const fs = pool.filter((f) => f.festival === festival);
    const by = (g: LanguageGroup) => fs.filter((f) => languageGroup(f) === g).length;
    return {
      festival,
      label: festivalLabel(festival),
      total: fs.length,
      host: by("host"),
      english: by("english"),
      other: by("other"),
      hostLanguages: hostLanguages(festival),
      languages: count(fs),
    };
  });
  return { rows, total: pool.length, languages: count(pool) };
}

export function festivalStats(e: Edition) {
  const analysed = analysedIn(e);
  return festivalsIn(e).map((festival) => {
    const all = filmsIn(e).filter((f) => f.festival === festival);
    const fs = analysed.filter((f) => f.festival === festival);
    const winners = all.filter((f) => f.winner).sort((a, b) => b.edition - a.edition);
    return {
      festival,
      label: festivalLabel(festival),
      films: fs,
      total: all.length,
      brightness: fs.length ? round(median(fs.map((f) => f.avgBrightness!))) : null,
      runtime: median(runtimes(all)),
      languages: languagesIn(all).length,
      winners,
    };
  });
}

export const winnersIn = (e: Edition) => filmsIn(e).filter((f) => f.winner);

/** Awards per festival; films without enough images are left out (their palette can't be shown). */
export function awardsByFestival(e: Edition) {
  const pool = filmsIn(e);
  const groups = festivalsIn(e).map((fe) => {
    const rows = pool
      .filter((f) => f.festival === fe && f.dataLevel !== "insufficient")
      .flatMap((f) => f.awards.map((a) => ({ film: f, ...a })));
    rows.sort((a, b) => b.film.edition - a.film.edition || a.rank - b.rank);
    return { festival: fe, label: festivalLabel(fe), rows };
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
export type Lens = "color" | "length" | "language" | "countries";
export interface Insight {
  lens: Lens;
  title: string;
  body: string;
  params?: Record<string, string>;
}

const pct = (n: number, of: number) => Math.round((n / (of || 1)) * 100);
/** Festival name inside a sentence ("the Berlinale"). */
const inText = (label: string) => (label === "Berlinale" ? "the Berlinale" : label);
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : (xs[0] ?? ""));

export function lengthInsights(e: Edition): Insight[] {
  const L = lengthStats(e);
  if (L.all.length < 10) return [];
  const out: Insight[] = [];
  const rows = L.rows.filter((r) => r.films.length >= 5).sort((a, b) => b.median - a.median);
  if (rows.length >= 2) {
    const [top, low] = [rows[0], rows.at(-1)!];
    out.push({
      lens: "length",
      title: `${top.label} runs longest`,
      body: `${top.long} of ${top.films.length} films in ${inText(top.label)} last two hours or more (median ${hm(top.median)}). In ${inText(low.label)}, the median is ${hm(low.median)}.`,
      params: { x: "runtime", y: "countries", festival: top.festival },
    });
  }
  if (L.winnersMedian !== null) {
    const diff = Math.round(L.winnersMedian - L.othersMedian);
    out.push({
      lens: "length",
      title: Math.abs(diff) < 5 ? "Winners aren’t longer" : diff > 0 ? "Winners run longer" : "Winners run shorter",
      body: `The ${L.winners} top-prize winners have a median of ${hm(L.winnersMedian)}, against ${hm(L.othersMedian)} for the rest of the selection${
        Math.abs(diff) < 5 ? ": length doesn’t predict the prize." : ` (${Math.abs(diff)} minutes ${diff > 0 ? "more" : "less"}).`
      }`,
      params: { x: "runtime", y: "countries", color: "winner" },
    });
  }
  if (L.longest && L.shortest) {
    out.push({
      lens: "length",
      title: `From ${hm(L.shortest.runtimeMin!)} to ${hm(L.longest.runtimeMin!)}`,
      body: `${L.longest.title} (${L.longest.runtimeMin} min) is the longest film selected; ${L.shortest.title} (${L.shortest.runtimeMin} min), the shortest. ${pct(L.long, L.all.length)}% of all films pass two hours.`,
      params: { x: "runtime", y: "countries", film: L.longest.id },
    });
  }
  return out;
}

export function languageInsights(e: Edition): Insight[] {
  const S = languageStats(e);
  if (S.total < 10) return [];
  const out: Insight[] = [];
  const rows = S.rows.filter((r) => r.total >= 5);
  const most = [...rows].sort((a, b) => b.languages.length / b.total - a.languages.length / a.total)[0];
  if (most) {
    out.push({
      lens: "language",
      title: `${most.label} speaks the most languages`,
      body: `${most.languages.length} languages in ${most.total} films. Across all festivals, films are in ${S.languages.length} languages; the most common are ${list(S.languages.slice(0, 3).map(([l, n]) => `${l} (${n})`))}.`,
      params: { x: "runtime", y: "countries", festival: most.festival },
    });
  }
  // English-speaking hosts are left out: there, "local" and "English" are the same thing.
  const local = rows.filter((r) => r.hostLanguages.length && !r.hostLanguages.includes("English")).sort((a, b) => b.host / b.total - a.host / a.total);
  if (local.length >= 2) {
    const [a, z] = [local[0], local.at(-1)!];
    out.push({
      lens: "language",
      title: "Home advantage",
      body: `${pct(a.host, a.total)}% of the films in ${inText(a.label)} are in ${a.hostLanguages[0]}${a.hostLanguages.length > 1 ? " or another language of the host country" : ""}. In ${inText(z.label)}, only ${pct(z.host, z.total)}%.`,
      params: { x: "runtime", y: "countries", lang: a.hostLanguages[0], festival: a.festival },
    });
  }
  const english = filmsIn(e).filter((f) => f.language === "English").length;
  out.push({
    lens: "language",
    title: "English is not the default",
    body: `Only ${english} of ${S.total} films (${pct(english, S.total)}%) are originally in English. ${pct(S.rows.reduce((n, r) => n + r.other, 0), S.total)}% are in neither English nor the host country’s language.`,
    params: { x: "runtime", y: "countries", lang: "English" },
  });
  return out;
}

/** The strongest findings of each chapter, for the top of the page. */
export function highlights(e: Edition): Insight[] {
  const c = colorInsights(e);
  return [...lengthInsights(e).slice(0, 2), ...languageInsights(e).slice(0, 2), ...c.filter((i) => i.lens === "color").slice(0, 1), ...c.filter((i) => i.lens === "countries")];
}

export function colorInsights(e: Edition): Insight[] {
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
        lens: "color",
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
    lens: "color",
    title: "Festival cinema runs warm",
    body: `In ${fam.leadWarm} of ${analysed.length} films the most characteristic color is warm: browns, ochres, reds. Cool blues and greens cover only ${fam.parts.find((p) => p.key === "cool")!.pct}% of all palettes.`,
  });
  const bySat = [...analysed].sort((a, b) => b.avgSaturation! - a.avgSaturation!);
  const muted = analysed.filter((f) => f.avgSaturation! < 20).length;
  out.push({
    lens: "color",
    title: "Muted, not vivid",
    body: `${muted} of ${analysed.length} films score under 20 on a 0–100 saturation scale. The most vivid, ${bySat[0].title}, only reaches ${bySat[0].avgSaturation}.`,
    params: { x: "saturation", y: "brightness", film: bySat[0].id },
  });
  const bw = analysed.filter((f) => f.avgSaturation! < 2);
  if (bw.length > 0) {
    const names = bw.map((f) => f.title);
    out.push({
      lens: "color",
      title: "Black and white is back",
      body: `${names.length > 2 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(" and ")} sit${bw.length === 1 ? "s" : ""} at the far left of the chart: no color at all.`,
      params: { x: "saturation", y: "brightness", film: bw[0].id },
    });
  }
  const byLight = [...analysed].sort((a, b) => b.avgBrightness! - a.avgBrightness!);
  const [brightest, darkest] = [byLight[0], byLight[byLight.length - 1]];
  out.push({
    lens: "color",
    title: "The brightest and the darkest",
    body: `${brightest.title} (${brightest.avgBrightness}) is ${(brightest.avgBrightness! / darkest.avgBrightness!).toFixed(1)} times as bright as ${darkest.title} (${darkest.avgBrightness}).`,
    params: { x: "saturation", y: "brightness", film: brightest.id },
  });
  const w = winnersIn(e).filter((f) => f.dataLevel !== "insufficient");
  if (w.length >= 3) {
    const wl = w.map((f) => f.avgBrightness!);
    out.push({
      lens: "color",
      title: "Winners don’t share a look",
      body: `The ${w.length} top-prize winners range from ${Math.min(...wl)} to ${Math.max(...wl)} in brightness, spread across the chart rather than clustered.`,
      params: { x: "saturation", y: "brightness", color: "winner" },
    });
  }
  const cp = coproductions(e);
  if (cp.top.length >= 3) {
    out.push({
      lens: "countries",
      title: `${cp.top[0][0]} is everywhere`,
      body: `${cp.top[0][0]} co-produced ${cp.top[0][1]} of the ${cp.total} films in the ${label} selections, followed by ${cp.top[1][0]} (${cp.top[1][1]}) and ${cp.top[2][0]} (${cp.top[2][1]}). ${cp.multi} films had more than one producing country.`,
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

/** "Palme d’Or 2026" */
export function prizeLabel(f: Film): string {
  return `${topPrize(f.festival)} ${f.edition}`;
}

/** Films that illustrate the scales in "How to read". */
export function scaleExamples(e: Edition) {
  const analysed = analysedIn(e);
  const byL = [...analysed].sort((a, b) => a.avgBrightness! - b.avgBrightness!);
  const byS = [...analysed].sort((a, b) => a.avgSaturation! - b.avgSaturation!);
  return { darkest: byL[0], brightest: byL.at(-1)!, leastSaturated: byS[0], mostSaturated: byS.at(-1)! };
}

/** Share of the same edition's films with a lower value (0–100); every film that has the value counts. */
export function percentile(f: Film, value: (x: Film) => number | null): number | null {
  const v = value(f);
  if (v === null) return null;
  const vals = filmsIn(f.edition).map(value).filter((x): x is number => x !== null);
  return vals.length ? Math.round((vals.filter((x) => x < v).length / vals.length) * 100) : null;
}
