"use client";

import { useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { filmsIn, scopeLabel } from "@/lib/data";
import { DEFAULT_X, DEFAULT_Y, availableMetrics, getMetric, type Metric } from "@/lib/metrics";
import type { Film } from "@/types/film";
import { festivalsOf } from "@/lib/festivals";
import { PaletteBar } from "./PaletteBar";
import { awardLine, countryLine } from "@/lib/format";
import { exportChart } from "@/lib/export-png";
import { FilmSearch } from "./FilmSearch";
import { rememberExplorerView } from "@/lib/explorer-view";

// Categorical slots validated for scatter (all-pairs, colorblind-safe): max 3 hues.
// Festivals (5) exceed that cap, so festival is a highlight filter, not a color.
const SLOT = ["#257de0", "#f47230", "#00b894"] as const;
const CONTEXT_GRAY = "#b7bec8";

type ColorMode = "format" | "winner" | "year" | "none";

interface Group {
  key: string;
  label: string;
  color: string;
  match: (f: Film) => boolean;
}

const COLOR_MODES: { key: ColorMode; label: string; groups: Group[] }[] = [
  {
    key: "format",
    label: "Format",
    groups: [
      { key: "fiction", label: "Fiction", color: SLOT[0], match: (f) => f.format === "Fiction" },
      { key: "documentary", label: "Documentary", color: SLOT[1], match: (f) => f.format === "Documentary" },
      { key: "animation", label: "Animation", color: SLOT[2], match: (f) => f.format === "Animation" },
    ],
  },
  {
    key: "winner",
    label: "Awards",
    groups: [
      { key: "winner", label: "Top prize", color: SLOT[1], match: (f) => f.winner },
      { key: "award", label: "Other award", color: SLOT[2], match: (f) => !f.winner && f.awards.length > 0 },
      { key: "competition", label: "No award", color: SLOT[0], match: (f) => f.awards.length === 0 },
    ],
  },
  {
    key: "year",
    label: "Year",
    groups: [], // filled per scope: one group per edition (at most 3 colors)
  },
  {
    key: "none",
    label: "No grouping",
    groups: [{ key: "all", label: "All films", color: SLOT[0], match: () => true }],
  },
];

/** Everything that depends on which edition (year) is on screen. */
function useScope(edition: number | null) {
  return useMemo(() => {
    const films = filmsIn(edition);
    // Films with too few images are not plotted on color axes (PRD v1.2, option A); on axes that don't come
    // from images (runtime, countries) every film is plotted.
    const analysed = films.filter((f) => f.dataLevel !== "insufficient");
    const editions = [...new Set(films.map((f) => f.edition))].sort();
    const colorOptions = COLOR_MODES.map((c) => ({
      ...c,
      groups:
        c.key === "year"
          ? editions.slice(-3).map((y, i) => ({
              key: String(y), label: String(y), color: SLOT[i], match: (f: Film) => f.edition === y,
            }))
          : c.groups.filter((g) => films.some(g.match)),
    })).filter((c) => c.key !== "year" || c.groups.length > 1);
    const byCount = (values: string[]) => {
      const n = new Map<string, number>();
      values.forEach((v) => n.set(v, (n.get(v) ?? 0) + 1));
      return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v, c]) => ({ value: v, count: c }));
    };
    return {
      films,
      analysed,
      festivals: festivalsOf(films),
      metricOptions: availableMetrics(films),
      colorOptions,
      countries: byCount(films.flatMap((f) => f.countries)),
      languages: byCount(films.map((f) => f.language).filter((l): l is string => Boolean(l))),
    };
  }, [edition]);
}

interface Point {
  x: number;
  y: number;
  film: Film;
}

function toPoints(list: Film[], x: Metric, y: Metric): Point[] {
  const out: Point[] = [];
  for (const film of list) {
    const xv = x.value(film);
    const yv = y.value(film);
    if (xv !== null && yv !== null) out.push({ x: xv, y: yv, film });
  }
  return out;
}

// Round axis bounds to readable steps (1, 2, 2.5, 5 × 10ⁿ) so ticks read 20, 30, 40…
function niceScale(values: number[], target = 5) {
  if (values.length === 0) return { domain: [0, 1] as [number, number], ticks: [0, 1] };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const raw = (max - min || 1) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 100) / 100);
  return { domain: [lo, hi] as [number, number], ticks };
}

function axisLabel(m: Metric) {
  return m.unit ? `${m.label} (${m.unit})` : m.label;
}

export function Explorer({ edition = null }: { edition?: number | null }) {
  const params = useSearchParams();
  const { films, analysed, festivals, metricOptions, colorOptions, countries, languages } = useScope(edition);
  const x = getMetric(params.get("x"), DEFAULT_X, metricOptions);
  const y = getMetric(params.get("y"), DEFAULT_Y, metricOptions);
  const colorMode = colorOptions.find((c) => c.key === params.get("color")) ?? colorOptions[0];
  const festivalParam = params.get("festival");
  const festival = festivals.find((f) => f === festivalParam) ?? null;
  const country = countries.find((c) => c.value === params.get("country"))?.value ?? null;
  const language = languages.find((l) => l.value === params.get("lang"))?.value ?? null;
  const selected = films.find((f) => f.id === params.get("film")) ?? null;
  const plottable = x.visual || y.visual ? analysed : films;
  const filtered = Boolean(festival || country || language);

  // View state lives in the URL so any view can be shared (PRD 4.3).
  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value === null) next.delete(key);
      else next.set(key, value);
      const qs = next.toString();
      window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
      rememberExplorerView(qs);
    },
    [params],
  );

  const { groups, context, missing } = useMemo(() => {
    // Festival, country and language highlight the matching films; the rest stay as gray context.
    const match = (f: Film) =>
      (!festival || f.festival === festival) &&
      (!country || f.countries.includes(country)) &&
      (!language || f.language === language);
    const inFocus = plottable.filter(match);
    const outOfFocus = plottable.filter((f) => !match(f));
    const plotted = toPoints(inFocus, x, y);
    return {
      groups: colorMode.groups.map((g) => ({
        ...g,
        points: plotted.filter((p) => g.match(p.film)),
      })),
      context: toPoints(outOfFocus, x, y),
      missing: films.filter(match).length - plotted.length,
    };
  }, [festival, country, language, x, y, colorMode, films, plottable]);

  const shown = groups.reduce((n, g) => n + g.points.length, 0);
  const focusLabel = [festival, country && `co-produced by ${country}`, language && `in ${language}`].filter(Boolean).join(", ");
  const chartBox = useRef<HTMLDivElement>(null);

  function downloadChart() {
    const svg = chartBox.current?.querySelector("svg.recharts-surface") as SVGSVGElement | null;
    if (!svg) return;
    const legend = [
      ...(colorMode.groups.length > 1 ? colorMode.groups.map((g) => ({ label: g.label, color: g.color })) : []),
      ...(filtered ? [{ label: "Other films", color: CONTEXT_GRAY }] : []),
    ];
    const sub = `${shown} films from the ${scopeLabel(edition)} official competitions${focusLabel ? `, ${focusLabel}` : ""}`;
    void exportChart(svg, `${y.label} by ${x.label.toLowerCase()}`, sub, legend);
  }

  // Axes cover every dot drawn, including the gray context ones.
  const { xScale, yScale } = useMemo(() => {
    const all = [...groups.flatMap((g) => g.points), ...context];
    return { xScale: niceScale(all.map((p) => p.x)), yScale: niceScale(all.map((p) => p.y)) };
  }, [groups, context]);

  return (
    <section id="explorer" aria-labelledby="explorer-title" className="mx-auto w-full max-w-5xl scroll-mt-6 px-6 pt-14">
      <p className="text-sm text-ink-soft">Explore</p>
      <h2 id="explorer-title" className="font-display text-3xl font-medium tracking-tight">
        {y.label} by {x.label.toLowerCase()}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        {shown} films from {scopeLabel(edition)}
        {focusLabel ? ` (${focusLabel})` : ""}
        {missing > 0
          ? `, plus ${missing} ${x.visual || y.visual ? "without enough images yet" : "without data for these axes"} (find them with search)`
          : ""}
        . Hover a dot to see
        the film; click or tap it to select it.
      </p>

      <div className="mt-5">
        <FilmSearch films={films} onPick={(f) => setParam("film", f.id)} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:flex sm:flex-wrap sm:gap-x-5">
        <Select label="Horizontal axis" value={x.key} onChange={(v) => setParam("x", v)}
          options={metricOptions.map((m) => ({ value: m.key, label: m.label }))} />
        <Select label="Vertical axis" value={y.key} onChange={(v) => setParam("y", v)}
          options={metricOptions.map((m) => ({ value: m.key, label: m.label }))} />
        <Select label="Color by" value={colorMode.key} onChange={(v) => setParam("color", v)}
          options={colorOptions.map((c) => ({ value: c.key, label: c.label }))} />
        <Select label="Festival" value={festival ?? "all"}
          onChange={(v) => setParam("festival", v === "all" ? null : v)}
          options={[{ value: "all", label: "All festivals" }, ...festivals.map((f) => ({ value: f, label: f }))]} />
        <Select label="Country" value={country ?? "all"}
          onChange={(v) => setParam("country", v === "all" ? null : v)}
          options={[{ value: "all", label: "All countries" }, ...countries.map((c) => ({ value: c.value, label: `${c.value} (${c.count})` }))]} />
        {languages.length > 0 && (
          <Select label="Language" value={language ?? "all"}
            onChange={(v) => setParam("lang", v === "all" ? null : v)}
            options={[{ value: "all", label: "All languages" }, ...languages.map((l) => ({ value: l.value, label: `${l.value} (${l.count})` }))]} />
        )}
      </div>

      {colorMode.groups.length > 1 && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft" aria-label="Legend">
          {colorMode.groups.map((g) => (
            <li key={g.key} className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ backgroundColor: g.color }} />
              {g.label}
            </li>
          ))}
          {filtered && (
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block size-2.5 rounded-full" style={{ backgroundColor: CONTEXT_GRAY }} />
              Other films
            </li>
          )}
        </ul>
      )}

      <div ref={chartBox} className="mt-4 h-[420px] w-full rounded-md bg-white p-2 sm:h-[520px] sm:p-4">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 12, right: 16, bottom: 36, left: 12 }}>
            <CartesianGrid stroke="#e7e7e7" />
            <XAxis
              type="number"
              dataKey="x"
              name={x.label}
              domain={xScale.domain}
              ticks={xScale.ticks}
              tick={{ fill: "#666666", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#c2c2c2" }}
              label={{ value: axisLabel(x), position: "bottom", offset: 16, fill: "#666666", fontSize: 13 }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name={y.label}
              domain={yScale.domain}
              ticks={yScale.ticks}
              tick={{ fill: "#666666", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={44}
              label={{ value: axisLabel(y), angle: -90, position: "insideLeft", offset: 4, dy: 60, fill: "#666666", fontSize: 13 }}
            />
            <Tooltip
              cursor={false}
              isAnimationActive={false}
              content={(props) => <FilmTooltip {...props} x={x} y={y} />}
            />
            {context.length > 0 && (
              <Scatter data={context} fill={CONTEXT_GRAY} isAnimationActive={false}
                shape={(p: ShapeProps) => (
                  <Dot cx={p.cx} cy={p.cy} fill={CONTEXT_GRAY} fillOpacity={0.6} r={4}
                    selected={p.payload?.film.id === selected?.id}
                    onSelect={() => p.payload && setParam("film", p.payload.film.id)} />
                )} />
            )}
            {groups.map((g) => (
              <Scatter key={g.key} name={g.label} data={g.points} fill={g.color} isAnimationActive={false}
                shape={(p: ShapeProps) => (
                  <Dot cx={p.cx} cy={p.cy} fill={g.color} r={5.5}
                    selected={p.payload?.film.id === selected?.id}
                    onSelect={() => p.payload && setParam("film", p.payload.film.id)} />
                )} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={downloadChart}
          className="rounded-md border border-rule bg-white px-4 py-2 text-sm text-ink hover:bg-paper"
        >
          Download PNG
        </button>
      </div>

      {selected && <SelectedFilm film={selected} onClear={() => setParam("film", null)} />}
    </section>
  );
}

interface ShapeProps {
  cx?: number;
  cy?: number;
  payload?: Point;
}

interface DotProps {
  cx?: number;
  cy?: number;
  fill: string;
  fillOpacity?: number;
  r?: number;
  selected?: boolean;
  onSelect: () => void;
}

// Dot with a thin white ring so overlapping films stay distinguishable.
// The selected film gets a dark outer ring. Hit area is larger than the mark.
function Dot({ cx, cy, fill, fillOpacity = 1, r = 5, selected = false, onSelect }: DotProps) {
  if (cx === undefined || cy === undefined) return null;
  return (
    <g onClick={onSelect} style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={12} fill="transparent" />
      {selected && <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke="#14213d" strokeWidth={2} />}
      <circle cx={cx} cy={cy} r={r} fill={fill} fillOpacity={selected ? 1 : fillOpacity} stroke="#ffffff" strokeWidth={1.5} />
    </g>
  );
}

function SelectedFilm({ film, onClear }: { film: Film; onClear: () => void }) {
  return (
    <div className="mt-4 flex flex-col gap-4 rounded-md border border-rule bg-white p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{film.title}</p>
        <p className="text-sm text-ink-soft">
          {film.director}, {countryLine(film, 2)}. {film.festival} {film.edition}.
          {film.awards.length > 0 && <span className="block text-ink">{awardLine(film)}</span>}
        </p>
        {film.dataLevel === "insufficient" ? (
          <p className="mt-2 text-sm text-ink-soft">Not enough images yet to analyse this film, so it is not on the chart.</p>
        ) : (
          <PaletteBar palette={film.palette} className="mt-3 h-5" />
        )}
      </div>
      <div className="flex items-center gap-4 text-sm">
        <Link href={`/film/${film.id}`} className="rounded-md bg-ink px-4 py-2 text-paper hover:opacity-90">
          Open film
        </Link>
        <button type="button" onClick={onClear} className="text-ink-soft underline underline-offset-4 hover:text-ink">
          Clear
        </button>
      </div>
    </div>
  );
}

function FilmTooltip({ active, payload, x, y }: TooltipContentProps & { x: Metric; y: Metric }) {
  const point = active && payload?.[0]?.payload ? (payload[0].payload as Point) : null;
  if (!point) return null;
  const f = point.film;
  return (
    <div className="w-64 rounded-md border border-rule bg-white p-3 text-sm shadow-sm">
      <p className="font-medium text-ink">{f.title}</p>
      <p className="text-ink-soft">
        {f.director}, {countryLine(f, 2)}
      </p>
      <p className="text-ink-soft">
        {f.festival} {f.edition}
      </p>
      {f.awards.length > 0 && <p className="text-ink">{awardLine(f)}</p>}
      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 tabular-nums">
        <dt className="text-ink-soft">{x.label}</dt>
        <dd className="text-right text-ink">{point.x} {x.unit === "0–100" ? "" : x.unit}</dd>
        <dt className="text-ink-soft">{y.label}</dt>
        <dd className="text-right text-ink">{point.y} {y.unit === "0–100" ? "" : y.unit}</dd>
      </dl>
      <PaletteBar palette={f.palette} className="mt-3 h-4" />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-ink-soft">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-rule bg-white px-3 py-2 text-ink sm:w-auto"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
