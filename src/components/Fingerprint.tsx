"use client";

import { useEffect, useRef, useState } from "react";
import type { Film } from "@/types/film";

// "Film Fingerprint" (PRD 4.2): the runtime split into 48 equal segments.
// Top band = dominant color per segment; below = brightness curve on the same timeline.
// Drawn at the container's real width (not scaled), so text stays 12px on phones.
const BAR_TOP = 0;
const BAR_H = 120;
const CURVE_TOP = BAR_H + 24;
const CURVE_H = 150;
const AXIS_Y = CURVE_TOP + CURVE_H;
const H = AXIS_Y + 28;

const INK = "#14213d";
const INK_SOFT = "#4a5670";
const GRID = "#dfe4ea";

export function Fingerprint({ film }: { film: Film }) {
  const segs = film.segments ?? [];
  const runtime = film.runtimeMin ?? 0;
  const [active, setActive] = useState<number | null>(null);
  const [W, setW] = useState(960);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = W < 600;
  const LEFT = narrow ? 30 : 40; // room for brightness labels
  const PLOT_W = W - LEFT;
  const GAP = narrow ? 1 : 2;
  const n = segs.length;
  const segW = PLOT_W / n;
  const xCenter = (i: number) => LEFT + segW * i + segW / 2;
  const yFor = (b: number) => CURVE_TOP + CURVE_H - (b / 100) * CURVE_H;
  const minuteAt = (frac: number) => Math.round(runtime * frac);

  const path = segs
    .map((s, i) => `${i === 0 ? "M" : "L"}${xCenter(i).toFixed(1)},${yFor(s.brightness).toFixed(1)}`)
    .join(" ");

  const seg = active !== null ? segs[active] : null;
  const from = active !== null ? minuteAt(active / n) : 0;
  const to = active !== null ? minuteAt((active + 1) / n) : 0;

  return (
    <figure ref={wrap} className="w-full">
      <p className="flex min-h-7 flex-wrap items-center gap-x-3 text-sm text-ink-soft" aria-live="polite">
        {seg ? (
          <>
            <span className="inline-block size-4 rounded-sm border border-rule" style={{ backgroundColor: seg.hex }} />
            <span className="text-ink">
              Minutes {from}–{to}
            </span>
            <span>Brightness {seg.brightness}</span>
            <span className="tabular-nums">{seg.hex}</span>
          </>
        ) : (
          "Hover or tap a segment to see its color and brightness."
        )}
      </p>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        className="mt-2 block max-w-full"
        role="img"
        aria-label={`Fingerprint of ${film.title}: dominant color and brightness across ${n} equal segments of the film.`}
        onMouseLeave={() => setActive(null)}
      >
        {/* Color band */}
        {segs.map((s, i) => (
          <rect
            key={s.index}
            x={LEFT + segW * i + GAP / 2}
            y={BAR_TOP}
            width={segW - GAP}
            height={BAR_H}
            rx={narrow ? 1 : 2}
            fill={s.hex}
          />
        ))}

        {/* Brightness grid + labels */}
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={W} y1={yFor(v)} y2={yFor(v)} stroke={GRID} strokeWidth={1} />
            <text x={LEFT - 8} y={yFor(v) + 4} textAnchor="end" fontSize={12} fill={INK_SOFT}>
              {v}
            </text>
          </g>
        ))}
        <text x={LEFT} y={CURVE_TOP - 8} fontSize={12} fill={INK_SOFT}>
          Brightness (0–100)
        </text>

        {/* Active segment guide (drawn under the line) */}
        {seg && active !== null && (
          <>
            <rect
              x={LEFT + segW * active + GAP / 2 - 1}
              y={BAR_TOP - 1}
              width={segW - GAP + 2}
              height={BAR_H + 2}
              rx={3}
              fill="none"
              stroke={INK}
              strokeWidth={2}
            />
            <line x1={xCenter(active)} x2={xCenter(active)} y1={CURVE_TOP} y2={AXIS_Y} stroke={INK_SOFT} strokeWidth={1} strokeDasharray="3 3" />
          </>
        )}

        <path d={path} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {seg && active !== null && (
          <circle cx={xCenter(active)} cy={yFor(seg.brightness)} r={5} fill={INK} stroke="#ffffff" strokeWidth={2} />
        )}

        {/* Time axis: minutes at 0, 25, 50, 75, 100% of runtime */}
        <line x1={LEFT} x2={W} y1={AXIS_Y} y2={AXIS_Y} stroke="#c2c2c2" strokeWidth={1} />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text
            key={f}
            x={LEFT + PLOT_W * f}
            y={AXIS_Y + 18}
            textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"}
            fontSize={12}
            fill={INK_SOFT}
          >
            {minuteAt(f)} min
          </text>
        ))}

        {/* Hit areas: one full-height column per segment (bigger than the marks) */}
        {segs.map((s, i) => (
          <rect
            key={`hit-${s.index}`}
            x={LEFT + segW * i}
            y={0}
            width={segW}
            height={AXIS_Y}
            fill="transparent"
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
          />
        ))}
      </svg>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink-soft">Segment data (table)</summary>
        <div className="mt-2 max-h-80 overflow-y-auto">
          <table className="w-full border-collapse text-left tabular-nums">
            <thead className="sticky top-0 bg-paper text-ink-soft">
              <tr>
                <th className="py-1 pr-4 font-medium">Segment</th>
                <th className="py-1 pr-4 font-medium">Minutes</th>
                <th className="py-1 pr-4 font-medium">Color</th>
                <th className="py-1 font-medium">Brightness</th>
              </tr>
            </thead>
            <tbody>
              {segs.map((s, i) => (
                <tr key={s.index} className="border-t border-rule/60">
                  <td className="py-1 pr-4">{s.index}</td>
                  <td className="py-1 pr-4">
                    {minuteAt(i / n)}–{minuteAt((i + 1) / n)}
                  </td>
                  <td className="py-1 pr-4">
                    <span className="mr-2 inline-block size-3 rounded-sm align-middle" style={{ backgroundColor: s.hex }} />
                    {s.hex}
                  </td>
                  <td className="py-1">{s.brightness}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
