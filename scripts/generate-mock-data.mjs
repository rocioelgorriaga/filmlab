// Generates a SIMULATED dataset (invented titles and directors, fake metrics)
// so the UI can be built before the Stage 0 pilot. Deterministic: same output every run.
// Usage: node scripts/generate-mock-data.mjs
import { writeFileSync } from "node:fs";

const SEGMENTS = 48;
const EDITION = 2025;

// Seeded PRNG (mulberry32) so the data never changes between runs
let seed = 20251210;
function rand() {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => a + rand() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;

const FESTIVALS = [
  { name: "Cannes", count: 21 },
  { name: "Venice", count: 21 },
  { name: "Berlin", count: 19 },
  { name: "San Sebastián", count: 16 },
  { name: "Locarno", count: 18 },
];

const COUNTRIES = ["France", "Italy", "Germany", "Spain", "Argentina", "Mexico", "Brazil", "Chile",
  "Japan", "South Korea", "China", "Iran", "Turkey", "Romania", "Poland", "Belgium", "Denmark",
  "Norway", "Portugal", "United States", "United Kingdom", "Austria", "Greece", "India", "Philippines"];

const TITLE_A = ["The Quiet", "A Long", "Salt", "Northern", "The Last", "Paper", "Glass", "Distant",
  "Silent", "Burning", "Winter", "The Hollow", "Red", "Low", "Small", "Golden", "Late", "Blue",
  "Open", "The Second", "Bitter", "Pale", "Wild", "Empty", "Night"];
const TITLE_B = ["Harbor", "Season", "Houses", "Light", "Orchard", "Mother", "River", "Hours", "Field",
  "Border", "Garden", "Rooms", "Machine", "Island", "Station", "Sisters", "Weather", "Animals",
  "Bridge", "Letters", "Ground", "Hands", "Shore", "Fever", "Saints"];

const FIRST = ["Ana", "Lucas", "Mira", "Tomás", "Yuki", "Elif", "Noor", "Jonas", "Ilse", "Marta",
  "Paolo", "Hana", "Radu", "Sofia", "Kenji", "Leila", "Mateo", "Ingrid", "Dario", "Camille",
  "Arash", "Lena", "Joaquín", "Ewa", "Min-jun"];
const LAST = ["Varga", "Moreau", "Okafor", "Lindqvist", "Ferrante", "Takeda", "Halvorsen", "Rahimi",
  "Costa", "Novak", "Duarte", "Weiss", "Popescu", "Ibarra", "Kowalski", "Sato", "Brandt", "Aydın",
  "Larrea", "Petrov", "Nakamura", "Esposito", "Vidal", "Kaur", "Delgado"];

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

const usedTitles = new Set();
function uniqueTitle() {
  let t;
  do { t = `${pick(TITLE_A)} ${pick(TITLE_B)}`; } while (usedTitles.has(t));
  usedTitles.add(t);
  return t;
}

function slug(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function makeFilm(festival, isWinner) {
  const format = rand() < 0.08 ? "Documentary" : rand() < 0.04 ? "Animation" : "Fiction";
  const title = uniqueTitle();

  // Each film gets a visual "personality": base hue, saturation, brightness and drift
  const baseHue = between(0, 360);
  const baseSat = format === "Animation" ? between(50, 75) : between(15, 60);
  const baseLight = between(18, 52);
  const hueDrift = between(5, 90);       // how much the palette travels
  const lightSwing = between(4, 18);     // how much light changes across acts

  const segments = [];
  const sats = [];
  const hues = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const p = i / (SEGMENTS - 1);
    const hue = (baseHue + hueDrift * Math.sin(p * Math.PI * between(0.8, 1.6)) + between(-8, 8) + 360) % 360;
    const sat = clamp(baseSat + between(-10, 10), 4, 90);
    const light = clamp(baseLight + lightSwing * Math.sin(p * Math.PI * 2 + between(0, 1)) + between(-6, 6), 4, 85);
    hues.push(hue); sats.push(sat);
    segments.push({ index: i + 1, hex: hslToHex(hue, sat, light), brightness: round1(light) });
  }

  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // Color variation: mean absolute hue change between consecutive segments, scaled to 0–100
  let hueChange = 0;
  for (let i = 1; i < hues.length; i++) {
    const d = Math.abs(hues[i] - hues[i - 1]);
    hueChange += Math.min(d, 360 - d);
  }
  const colorVariation = clamp(round1((hueChange / (hues.length - 1)) * 2.5), 0, 100);

  const runtimeMin = Math.round(format === "Documentary" ? between(75, 120) : between(85, 165));
  // ASL: log-normal-ish between ~2.5 and ~20 s; slow cinema at the long tail
  const asl = round1(clamp(Math.exp(between(Math.log(2.5), Math.log(20))), 2, 25));

  return {
    id: `${slug(festival)}-${EDITION}-${slug(title)}`,
    tmdbId: null,
    title,
    year: EDITION,
    runtimeMin,
    country: pick(COUNTRIES),
    director: `${pick(FIRST)} ${pick(LAST)}`,
    festival,
    edition: EDITION,
    winner: isWinner,
    format,
    avgBrightness: round1(mean(segments.map((s) => s.brightness))),
    avgSaturation: round1(mean(sats)),
    colorVariation,
    asl,
    segments,
  };
}

const films = [];
for (const f of FESTIVALS) {
  const winnerIdx = Math.floor(rand() * f.count);
  for (let i = 0; i < f.count; i++) films.push(makeFilm(f.name, i === winnerIdx));
}

const dataset = { isMock: true, generatedAt: new Date(Date.UTC(2026, 11, 10)).toISOString(), films };
writeFileSync(new URL("../src/data/films.json", import.meta.url), JSON.stringify(dataset));
console.log(`Wrote ${films.length} mock films to src/data/films.json`);
