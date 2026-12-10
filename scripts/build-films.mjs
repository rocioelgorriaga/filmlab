// Builds src/data/films.json (the only data the site reads) from:
//   data/tmdb/competitions-2025.json  metadata (TMDB) + festival, winner
//   data/palettes/<id>.json           palette level (press stills or TMDB images)
//   data/pilot/metrics/<id>.json      fingerprint level (full film), when it exists
// Usage: node scripts/build-films.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const MIN_IMAGES = 8;
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const COUNTRY = { "United States of America": "United States", "United Kingdom of Great Britain and Northern Ireland": "United Kingdom" };

const competition = read("data/tmdb/competitions-2025.json").films;
const films = competition.map((s) => {
  const id = `${slug(s.festival)}-${s.edition}-${slug(s.title)}`;
  const t = s.tmdb ?? {};
  const pal = existsSync(`data/palettes/${id}.json`) ? read(`data/palettes/${id}.json`) : null;
  const fp = existsSync(`data/pilot/metrics/${id}.json`) ? read(`data/pilot/metrics/${id}.json`) : null;
  const images = pal?.stills ?? 0;
  const dataLevel = fp ? "fingerprint" : images >= MIN_IMAGES ? "palette" : "insufficient";
  const useful = dataLevel !== "insufficient";
  const country = t.countries?.[0] ?? "";
  return {
    id,
    tmdbId: t.id ?? null,
    title: s.title,
    originalTitle: s.original_title || (t.originalTitle && t.originalTitle !== s.title ? t.originalTitle : null),
    year: Number((t.releaseDate ?? "").slice(0, 4)) || Number(s.edition),
    runtimeMin: t.runtimeMin ?? fp?.video?.durationMin ?? null,
    country: COUNTRY[country] ?? country,
    director: s.director.split(";").map((d) => d.trim()).join(", "),
    festival: s.festival,
    edition: Number(s.edition),
    winner: s.winner === true || s.winner === "true",
    format: t.format ?? "Fiction",
    dataLevel,
    palette: (pal?.palette ?? []).map(({ hex, share }) => ({ hex, share })),
    paletteSource: pal ? { kind: pal.source === "press stills" ? "press" : "tmdb", images } : null,
    avgBrightness: fp ? fp.avgBrightness : useful ? pal.avgBrightness : null,
    avgSaturation: fp ? fp.avgSaturation : useful ? pal.avgSaturation : null,
    colorVariation: fp?.colorVariation ?? null,
    asl: fp?.asl ?? null,
    segments: fp?.segments ?? null,
  };
});

const dataset = { isMock: false, generatedAt: new Date().toISOString(), films };
writeFileSync("src/data/films.json", JSON.stringify(dataset) + "\n");
const count = (lvl) => films.filter((f) => f.dataLevel === lvl).length;
console.log(`films.json: ${films.length} films · fingerprint ${count("fingerprint")} · palette ${count("palette")} · insufficient ${count("insufficient")}`);
