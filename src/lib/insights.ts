import { films } from "@/lib/data";
import type { Festival, Film } from "@/types/film";

// Home-page insights, computed from the data so they stay true when the data changes.

export const FESTIVALS: Festival[] = ["Cannes", "Venice", "Berlin", "San Sebastián", "Locarno"];
export const FESTIVAL_LABEL: Record<Festival, string> = {
  Cannes: "Cannes",
  Venice: "Venice",
  Berlin: "Berlinale",
  "San Sebastián": "San Sebastián",
  Locarno: "Locarno",
};

export const analysed = films.filter((f) => f.dataLevel !== "insufficient");

const by = (k: "avgBrightness" | "avgSaturation") => (a: Film, b: Film) => (b[k] ?? 0) - (a[k] ?? 0);

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const round = (v: number) => Math.round(v * 10) / 10;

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

/** A finding sets the explorer to a view (URL params) and says what to look at. */
export interface Finding {
  title: string;
  body: string;
  params: Record<string, string>;
}

export function findings(): Finding[] {
  const out: Finding[] = [];
  const bw = analysed.filter((f) => (f.avgSaturation ?? 99) < 2);
  if (bw.length > 0) {
    out.push({
      title: "Black and white is back",
      body: `${bw.map((f) => f.title).join(" and ")} sit${bw.length === 1 ? "s" : ""} at the far left: no color at all. ${bw.length} of ${analysed.length} competition films were shot in black and white.`,
      params: { x: "saturation", y: "brightness", film: bw[0].id },
    });
  }
  const byLight = [...analysed].sort(by("avgBrightness"));
  const [brightest, darkest] = [byLight[0], byLight[byLight.length - 1]];
  out.push({
    title: "The brightest and the darkest",
    body: `${brightest.title} (${brightest.avgBrightness}) is ${(brightest.avgBrightness! / darkest.avgBrightness!).toFixed(1)} times as bright as ${darkest.title} (${darkest.avgBrightness}). The competition median is ${round(median(analysed.map((f) => f.avgBrightness!)))}.`,
    params: { x: "saturation", y: "brightness", film: brightest.id },
  });
  const w = winners.filter((f) => f.dataLevel !== "insufficient");
  if (w.length >= 3) {
    const wl = w.map((f) => f.avgBrightness!);
    out.push({
      title: "Do the winners look alike?",
      body: `Not really. The ${w.length} main-prize winners range from ${Math.min(...wl)} to ${Math.max(...wl)} in brightness, spread across the chart rather than clustered.`,
      params: { x: "saturation", y: "brightness", color: "winner" },
    });
  }
  const stats = festivalStats().filter((s) => s.films.length >= 5);
  const top = [...stats].sort((a, b) => b.brightness - a.brightness);
  if (top.length >= 2) {
    const [hi, lo] = [top[0], top[top.length - 1]];
    out.push({
      title: `${hi.label} looks brightest`,
      body: `Median brightness of ${hi.brightness} across ${hi.films.length} films, against ${lo.brightness} at ${lo.label}. A tendency, not a rule: compare the dots.`,
      params: { x: "saturation", y: "brightness", festival: hi.festival },
    });
  }
  return out;
}

/** Palette for the hero: the Palme d'Or winner when it has one, else the first winner with a palette. */
export function heroFilm(): Film | undefined {
  return winners.find((f) => f.festival === "Cannes" && f.palette.length > 0) ?? winners.find((f) => f.palette.length > 0);
}
