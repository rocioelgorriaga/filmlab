// Builds src/data/films.json (the only data the site reads) from:
//   data/tmdb/competitions-2025.json  metadata (TMDB) + festival, winner
//   data/palettes/<id>.json           palette level (press stills or TMDB images)
//   data/pilot/metrics/<id>.json      fingerprint level (full film), when it exists
// Usage: node scripts/build-films.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const MIN_IMAGES = 8;
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const COUNTRY = { "United States of America": "United States", "United Kingdom of Great Britain and Northern Ireland": "United Kingdom" };
const regionName = new Intl.DisplayNames(["en"], { type: "region" });
const cleanCountry = (c) => COUNTRY[c] ?? c;

// Minimal CSV reader (quoted fields allowed) for data/seed/awards-*.csv
function csv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') q = false; else field += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
const seedFiles = (prefix) => readdirSync("data/seed").filter((f) => f.startsWith(prefix) && f.endsWith(".csv")).sort();
// awards-<year>.csv → rows tagged with their edition
const awardRows = seedFiles("awards-").flatMap((f) => {
  const edition = f.match(/(\d{4})/)[1];
  return csv(readFileSync(`data/seed/${f}`, "utf8")).map((r) => ({ ...r, edition }));
});
const languageName = new Intl.DisplayNames(["en"], { type: "language" });

/** Production countries with the origin country first (TMDB lists them in no meaningful order). */
function orderedCountries(t) {
  const names = (t.countries ?? []).map(cleanCountry);
  const codes = t.countryCodes ?? [];
  // With several origin countries, the one that speaks the film's original language goes first
  // (Sentimental Value: TMDB says FR, NO; the film is Norwegian).
  let originCodes = [...(t.originCountryCodes ?? [])];
  if (originCodes.length > 1 && t.originalLanguage) {
    let home = null;
    try { home = new Intl.Locale(t.originalLanguage).maximize().region; } catch {}
    if (home && originCodes.includes(home)) originCodes = [home, ...originCodes.filter((c) => c !== home)];
  }
  const origin = originCodes.map((code) => {
    const i = codes.indexOf(code);
    return i >= 0 ? names[i] : cleanCountry(regionName.of(code) ?? code);
  });
  return [...new Set([...origin, ...names])];
}

const competition = readdirSync("data/tmdb")
  .filter((f) => /^competitions-\d{4}\.json$/.test(f))
  .sort()
  .flatMap((f) => read(`data/tmdb/${f}`).films);
const films = competition.map((s) => {
  const id = `${slug(s.festival)}-${s.edition}-${slug(s.title)}`;
  // A "low" match (director doesn't match) is probably another film: don't use its metadata
  const t = s.match === "low" ? {} : (s.tmdb ?? {});
  const pal = existsSync(`data/palettes/${id}.json`) ? read(`data/palettes/${id}.json`) : null;
  const fp = existsSync(`data/pilot/metrics/${id}.json`) ? read(`data/pilot/metrics/${id}.json`) : null;
  const images = pal?.stills ?? 0;
  const dataLevel = fp ? "fingerprint" : images >= MIN_IMAGES ? "palette" : "insufficient";
  const useful = dataLevel !== "insufficient";
  const countries = orderedCountries(t);
  const awards = awardRows
    .filter((a) => a.edition === String(s.edition) && a.festival === s.festival && a.title === s.title)
    .map((a) => ({
      prize: a.prize,
      recipient: a.recipient || null,
      main: a.main === "true",
      rank: awardRows.filter((r) => r.edition === a.edition && r.festival === a.festival).indexOf(a),
    }));
  return {
    id,
    tmdbId: t.id ?? null,
    title: s.title,
    originalTitle: s.original_title || (t.originalTitle && t.originalTitle !== s.title ? t.originalTitle : null),
    year: Number((t.releaseDate ?? "").slice(0, 4)) || Number(s.edition),
    runtimeMin: t.runtimeMin ?? fp?.video?.durationMin ?? null,
    country: countries[0] ?? "",
    countries,
    director: s.director.split(";").map((d) => d.trim()).join(", "),
    festival: s.festival,
    edition: Number(s.edition),
    winner: s.winner === true || s.winner === "true",
    awards,
    language: t.originalLanguage ? languageName.of(t.originalLanguage) ?? null : null,
    languages: t.spokenLanguages ?? [],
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
const unmatched = awardRows.filter((a) => !films.some((f) => String(f.edition) === a.edition && f.festival === a.festival && f.title === a.title));
if (unmatched.length) console.warn("Awards with no matching film:", unmatched.map((a) => `${a.festival}: ${a.title}`).join("; "));
const years = [...new Set(films.map((f) => f.edition))].join(", ");
console.log(`films.json (${years}): ${films.length} films · fingerprint ${count("fingerprint")} · palette ${count("palette")} · insufficient ${count("insufficient")}`);
