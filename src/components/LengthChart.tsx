"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export interface LengthRow {
  festival: string;
  label: string;
  median: number;
  long: number;
  films: { id: string; title: string; runtime: number; winner: boolean; edition: number }[];
}

const WINNER = "#257de0";
const OTHER = "#b7bec8";
const DOT = 10; // px
const LANE = 9; // px between stacked dots

const hm = (m: number) => `${Math.floor(m / 60)}\u00a0h\u00a0${String(Math.round(m) % 60).padStart(2, "0")}`;

/** Simple beeswarm: each dot goes to the first lane (0, +1, −1, +2, −2…) where it doesn't touch a neighbor. */
function lanes(xs: number[], gap: number): number[] {
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
  const placed: { x: number; lane: number }[] = [];
  const out: number[] = new Array(xs.length).fill(0);
  for (const { x, i } of order) {
    for (const lane of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      if (!placed.some((p) => p.lane === lane && Math.abs(p.x - x) < gap)) {
        placed.push({ x, lane });
        out[i] = lane;
        break;
      }
    }
  }
  return out;
}

// One row per festival, one dot per film placed by its length; the median is the dark tick.
export function LengthChart({ rows }: { rows: LengthRow[] }) {
  const [hover, setHover] = useState<string | null>(null);
  // Track width in px, so stacked dots never overlap (on a phone the same minutes are fewer pixels).
  const track = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width || 700));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const gap = ((DOT + 2) / width) * 100;
  const all = rows.flatMap((r) => r.films.map((f) => f.runtime));
  const lo = Math.floor(Math.min(...all, 90) / 30) * 30;
  // The axis stops at 4 hours: a rare longer film (e.g. 6 h) would squeeze everything else. Those sit at the edge, marked.
  const CAP = 240;
  const hi = Math.min(Math.ceil(Math.max(...all, 150) / 30) * 30, CAP);
  const pos = (m: number) => ((Math.min(m, hi) - lo) / (hi - lo)) * 100;
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += 30) ticks.push(t);
  const hasWinners = rows.some((r) => r.films.some((f) => f.winner));

  return (
    <div className="rounded-md bg-white p-4 sm:p-6">
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-soft">
        {hasWinners && (
          <li className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: WINNER }} aria-hidden="true" />
            Top-prize winner
          </li>
        )}
        <li className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: OTHER }} aria-hidden="true" />
          Other films
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-4 w-0.5 bg-ink" aria-hidden="true" />
          Median
        </li>
      </ul>

      <div className="mt-4">
        {rows.map((r) => {
          const ln = lanes(r.films.map((f) => pos(f.runtime)), gap);
          const maxLane = Math.max(0, ...ln.map(Math.abs));
          const height = Math.max(44, DOT + maxLane * 2 * LANE + 14);
          return (
            <div key={r.festival} className="grid grid-cols-[5.5rem_1fr] items-center gap-3 border-t border-rule/70 sm:grid-cols-[8rem_1fr_4.5rem]">
              <div className="py-2 text-sm">
                <span className="font-medium text-ink">{r.label}</span>
                <span className="block text-xs text-ink-soft">{r.films.length} films</span>
              </div>
              <div className="relative mr-12" style={{ height }}>
                <span className="absolute inset-y-0 border-l border-dashed border-rule" style={{ left: `${pos(120)}%` }} aria-hidden="true" />
                <span
                  className="absolute top-1 bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-ink"
                  style={{ left: `${pos(r.median)}%` }}
                  aria-hidden="true"
                />
                {r.films
                  .map((f, i) => ({ f, lane: ln[i] }))
                  .sort((a, b) => Number(a.f.winner) - Number(b.f.winner))
                  .map(({ f, lane }) => (
                    <Link
                      key={f.id}
                      href={`/film/${f.id}`}
                      aria-label={`${f.title}, ${f.runtime} minutes`}
                      onMouseEnter={() => setHover(f.id)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(f.id)}
                      onBlur={() => setHover(null)}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1"
                      style={{ left: `${pos(f.runtime)}%`, top: `calc(50% + ${lane * LANE}px)` }}
                    >
                      <span
                        className="block rounded-full ring-2 ring-white"
                        style={{ width: DOT, height: DOT, backgroundColor: f.winner ? WINNER : OTHER }}
                      />
                      {f.runtime > hi && (
                        <span className="absolute top-1/2 left-full ml-0.5 -translate-y-1/2 text-[10px] whitespace-nowrap text-ink-soft tabular-nums">
                          {hm(f.runtime)} →
                        </span>
                      )}
                      {hover === f.id && (
                        <span
                          role="tooltip"
                          className={`pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-56 rounded-md border border-rule bg-white px-3 py-2 text-left text-xs shadow-sm ${
                            pos(f.runtime) > 70 ? "right-0" : pos(f.runtime) < 30 ? "left-0" : "left-1/2 -translate-x-1/2"
                          }`}
                        >
                          <span className="block font-medium text-ink">{f.title}</span>
                          <span className="block text-ink-soft tabular-nums">
                            {f.runtime} min · {hm(f.runtime)} · {f.edition}
                            {f.winner ? " · top prize" : ""}
                          </span>
                        </span>
                      )}
                    </Link>
                  ))}
              </div>
              <div className="hidden text-right text-sm sm:block">
                <span className="text-ink tabular-nums">{hm(r.median)}</span>
                <span className="block text-xs text-ink-soft">median</span>
              </div>
            </div>
          );
        })}
        <div className="grid grid-cols-[5.5rem_1fr] gap-3 border-t border-rule/70 sm:grid-cols-[8rem_1fr_4.5rem]">
          <span />
          <div ref={track} className="relative mr-12 h-6 text-xs whitespace-nowrap text-ink-soft tabular-nums">
            {ticks.map((t) => (
              <span
                key={t}
                className={`absolute top-1 ${t === hi ? "-translate-x-full" : t === lo ? "" : "-translate-x-1/2"} ${t % 60 ? "hidden sm:inline" : ""}`}
                style={{ left: `${pos(t)}%` }}
              >
                {t % 60 ? hm(t) : `${t / 60} h`}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
