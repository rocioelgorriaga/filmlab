// Fetches real metadata from TMDB for the competition list in data/seed/*.csv.
// Output: data/tmdb/competitions-<year>.json (+ review.md with matches to check by hand).
// It does NOT touch src/data/films.json: the site keeps simulated data until
// the visual metrics (Stage 0 pilot) exist for real films.
//
// Usage: TMDB_API_KEY=... node scripts/fetch-tmdb.mjs [data/seed/competitions-2025.csv]
// Accepts either the short v3 "API Key" or the long "API Read Access Token".
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";

const KEY = process.env.TMDB_API_KEY?.trim();
if (!KEY) {
  console.error("Missing TMDB_API_KEY. Add it as a repository secret (or export it locally).");
  process.exit(1);
}
const isToken = KEY.startsWith("eyJ");
const seedPath = process.argv[2] ?? "data/seed/competitions-2025.csv";

// ---------- CSV ----------
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

// ---------- TMDB ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function tmdb(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, v);
  const headers = { accept: "application/json" };
  if (isToken) headers.authorization = `Bearer ${KEY}`;
  else url.searchParams.set("api_key", KEY);
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status === 429) { await sleep(1000 * (attempt + 1)); continue; }
    if (res.status === 401) throw new Error("TMDB rejected the key (401). Check the TMDB_API_KEY secret.");
    if (!res.ok) throw new Error(`TMDB ${res.status} on ${path}`);
    await sleep(40);
    return res.json();
  }
  throw new Error(`TMDB kept rate-limiting ${path}`);
}

const norm = (s) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const lastName = (s) => norm(s).split(" ").pop();
// "Hong Sangsoo" vs "Hong Sang-soo": compare names with spaces and hyphens removed too
const squash = (s) => norm(s).replace(/ /g, "");

const detailsCache = new Map();
async function details(id) {
  if (!detailsCache.has(id)) {
    detailsCache.set(id, await tmdb(`/movie/${id}`, { append_to_response: "credits", language: "en-US" }));
  }
  return detailsCache.get(id);
}

function directorsOf(d) {
  return (d.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name);
}

async function match(film) {
  const seedDirectors = film.director.split(";").map((s) => s.trim()).filter(Boolean);
  const titles = [...new Set([film.title, film.original_title].filter(Boolean))];
  const candidates = new Map();
  // A manual IMDb id in the seed wins over title search (for generic titles like "Girl").
  if (film.imdb_id) {
    const r = await tmdb(`/find/${film.imdb_id}`, { external_source: "imdb_id" });
    for (const m of r.movie_results ?? []) candidates.set(m.id, { m, query: film.imdb_id });
  }
  for (const t of film.imdb_id && candidates.size ? [] : titles) {
    for (const year of [film.edition, String(Number(film.edition) - 1), ""]) {
      const r = await tmdb("/search/movie", { query: t, year, include_adult: "false" });
      for (const m of (r.results ?? []).slice(0, 5)) if (!candidates.has(m.id)) candidates.set(m.id, { m, query: t });
      if (candidates.size >= 8) break;
    }
  }

  let best = null;
  for (const { m, query } of candidates.values()) {
    const d = await details(m.id);
    const dirs = directorsOf(d);
    const directorHit = dirs.some((x) => seedDirectors.some((s) => lastName(s) === lastName(x) || squash(s) === squash(x)));
    const y = Number((d.release_date ?? "").slice(0, 4));
    const yearOk = y >= Number(film.edition) - 1 && y <= Number(film.edition) + 1;
    const titleHit = titles.some((t) => norm(t) === norm(d.title) || norm(t) === norm(d.original_title));
    const score = (directorHit ? 4 : 0) + (yearOk ? 2 : 0) + (titleHit ? 1 : 0);
    if (!best || score > best.score) best = { d, dirs, score, directorHit, yearOk, query };
  }

  if (!best) return { confidence: "none" };
  const confidence = best.directorHit && best.yearOk ? "high" : best.directorHit ? "medium" : "low";
  const genres = (best.d.genres ?? []).map((g) => g.name);
  const format = genres.includes("Animation") ? "Animation" : genres.includes("Documentary") ? "Documentary" : "Fiction";
  return {
    confidence,
    query: best.query,
    tmdb: {
      id: best.d.id,
      title: best.d.title,
      originalTitle: best.d.original_title,
      releaseDate: best.d.release_date || null,
      runtimeMin: best.d.runtime || null,
      countries: (best.d.production_countries ?? []).map((c) => c.name),
      countryCodes: (best.d.production_countries ?? []).map((c) => c.iso_3166_1),
      // Main country of origin (TMDB origin_country), shown first; production_countries has no meaningful order
      originCountryCodes: best.d.origin_country ?? [],
      originalLanguage: best.d.original_language ?? null,
      spokenLanguages: (best.d.spoken_languages ?? []).map((l) => l.english_name || l.name).filter(Boolean),
      directors: best.dirs,
      genres,
      format,
      imdbId: best.d.imdb_id || null,
    },
  };
}

// ---------- run ----------
const seed = parseCSV(readFileSync(seedPath, "utf8"));
const out = [];
for (const [i, film] of seed.entries()) {
  process.stdout.write(`[${i + 1}/${seed.length}] ${film.festival}: ${film.title} … `);
  try {
    const m = await match(film);
    out.push({ ...film, winner: film.winner === "true", match: m.confidence, tmdb: m.tmdb ?? null });
    console.log(m.confidence, m.tmdb ? `→ ${m.tmdb.title} (${m.tmdb.releaseDate ?? "no date"})` : "");
  } catch (e) {
    console.log("error");
    if (String(e.message).includes("401")) throw e;
    out.push({ ...film, winner: film.winner === "true", match: "error", error: String(e.message), tmdb: null });
  }
}

mkdirSync("data/tmdb", { recursive: true });
const name = basename(seedPath, ".csv");
writeFileSync(`data/tmdb/${name}.json`, JSON.stringify({ source: "TMDB", fetchedAt: new Date().toISOString(), films: out }, null, 2) + "\n");

const counts = out.reduce((a, f) => ((a[f.match] = (a[f.match] ?? 0) + 1), a), {});
const toCheck = out.filter((f) => f.match !== "high");
const lines = [
  `# TMDB match review: ${name}`,
  "",
  `Matches: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}.`,
  "",
  "**high** = director and year match. Everything else needs a manual check:",
  "",
  "| Festival | Seed title | Seed director | Match | TMDB title | TMDB directors | Release | TMDB id |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ...toCheck.map((f) => `| ${f.festival} | ${f.title} | ${f.director} | ${f.match} | ${f.tmdb?.title ?? ""} | ${f.tmdb?.directors.join(", ") ?? ""} | ${f.tmdb?.releaseDate ?? ""} | ${f.tmdb?.id ?? ""} |`),
  "",
  "This product uses the TMDB API but is not endorsed or certified by TMDB.",
];
writeFileSync(`data/tmdb/${name}-review.md`, lines.join("\n") + "\n");
console.log(`\nDone: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}. See data/tmdb/${name}-review.md`);
