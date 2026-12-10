import { festivalStats, type Edition } from "@/lib/insights";
import { Section } from "./Section";

// Small multiples: median brightness and median saturation per festival (one measure per chart,
// same order in both), plus each festival's films as a strip of their characteristic colors.
export function FestivalCompare({ edition }: { edition: Edition }) {
  const stats = festivalStats(edition);
  const maxB = Math.max(...stats.map((s) => s.brightness), 1);
  const maxS = Math.max(...stats.map((s) => s.saturation), 1);
  return (
    <Section
      id="festivals"
      title="Festivals compared"
      intro="Does each festival have a look? Medians of the films analysed in each competition, and every film’s characteristic color from darkest to lightest."
    >

      <div className="rounded-md bg-white p-4 sm:p-6">
        <div className="hidden grid-cols-[1.1fr_1fr_1fr_1.4fr] gap-6 pb-3 text-sm text-ink-soft sm:grid">
          <span>Festival</span>
          <span>Median brightness</span>
          <span>Median saturation</span>
          <span>Films</span>
        </div>
        <ul>
          {stats.map((s) => {
            const strip = [...s.films]
              .filter((f) => f.palette.length)
              .sort((a, b) => lightness(a.palette[0].hex) - lightness(b.palette[0].hex));
            return (
              <li
                key={s.festival}
                className="grid grid-cols-1 gap-2 border-t border-rule/70 py-4 text-sm sm:grid-cols-[1.1fr_1fr_1fr_1.4fr] sm:items-center sm:gap-6 sm:py-3"
              >
                <div>
                  <span className="font-medium text-ink">{s.label}</span>
                  <span className="block text-xs text-ink-soft">
                    {s.films.length} of {s.total} analysed
                  </span>
                </div>
                <div>
                  <span className="text-xs text-ink-soft sm:hidden">Median brightness</span>
                  <Bar value={s.brightness} max={maxB} />
                </div>
                <div>
                  <span className="text-xs text-ink-soft sm:hidden">Median saturation</span>
                  <Bar value={s.saturation} max={maxS} />
                </div>
                <div className="flex h-6 gap-[2px]" aria-hidden="true">
                  {strip.map((f) => (
                    <div key={f.id} className="h-full flex-1 rounded-[2px]" style={{ backgroundColor: f.palette[0].hex }} title={f.title} />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-2 text-xs text-ink-soft">Festivals with few films analysed (Locarno, San Sebastián) are less reliable.</p>
    </Section>
  );
}

/** Relative luminance of a hex color (0–1), to order swatches dark to light. */
function lightness(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-3 flex-1 rounded-r-sm bg-paper">
        <div className="h-full rounded-r-sm bg-ink" style={{ width: `${(value / max) * 100}%` }} />
      </div>
      <span className="w-10 text-right tabular-nums text-ink">{value}</span>
    </div>
  );
}
