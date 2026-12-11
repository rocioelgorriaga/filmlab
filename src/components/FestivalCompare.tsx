import Link from "next/link";
import { festivalStats, hm, type Edition } from "@/lib/insights";
import { Section } from "./Section";

// One row per festival, the three lenses side by side: length, languages, light, and every analysed film's
// characteristic color from darkest to lightest. One measure per column, same order in every row.
export function FestivalCompare({ edition }: { edition: Edition }) {
  const stats = festivalStats(edition);
  const maxR = Math.max(...stats.map((s) => s.runtime), 1);
  const maxL = Math.max(...stats.map((s) => s.languages), 1);
  const maxB = Math.max(...stats.map((s) => s.brightness ?? 0), 1);
  const cols = "sm:grid-cols-[1.3fr_1fr_1fr_1fr_1.3fr]";
  return (
    <Section
      id="festivals"
      title="Festivals compared"
      intro="Each festival at a glance: how long its films run, how many languages they speak and how they look."
    >
      <div className="rounded-md bg-white p-4 sm:p-6">
        <div className={`hidden gap-6 pb-3 text-sm text-ink-soft sm:grid ${cols}`}>
          <span>Festival</span>
          <span>Median length</span>
          <span>Languages</span>
          <span>Median brightness</span>
          <span>Colors</span>
        </div>
        <ul>
          {stats.map((s) => {
            const strip = [...s.films]
              .filter((f) => f.palette.length)
              .sort((a, b) => lightness(a.palette[0].hex) - lightness(b.palette[0].hex));
            return (
              <li key={s.festival} className={`grid grid-cols-1 gap-2 border-t border-rule/70 py-4 text-sm sm:items-center sm:gap-6 sm:py-3 ${cols}`}>
                <div>
                  <span className="font-medium text-ink">{s.label}</span>
                  <span className="block text-xs text-ink-soft">
                    {s.total} films
                    {s.winners.length > 0 && (
                      <>
                        {" · "}
                        {s.winners.map((w, i) => (
                          <span key={w.id}>
                            {i > 0 && ", "}
                            <Link href={`/film/${w.id}`} className="underline underline-offset-2 hover:text-ink">
                              {w.title}
                            </Link>
                          </span>
                        ))}
                      </>
                    )}
                  </span>
                </div>
                <Metric label="Median length" value={s.runtime} max={maxR} text={hm(s.runtime)} />
                <Metric label="Languages" value={s.languages} max={maxL} text={String(s.languages)} />
                {s.brightness !== null ? (
                  <Metric label="Median brightness" value={s.brightness} max={maxB} text={String(s.brightness)} />
                ) : (
                  <span className="text-xs text-ink-soft">No palettes yet</span>
                )}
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
      <p className="mt-2 text-xs text-ink-soft">
        Brightness and colors only count films with enough images; length and languages count every film.
      </p>
    </Section>
  );
}

function Metric({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  return (
    <div>
      <span className="text-xs text-ink-soft sm:hidden">{label}</span>
      <div className="flex items-center gap-2">
        <div className="h-3 flex-1 rounded-r-sm bg-paper">
          <div className="h-full rounded-r-sm bg-ink" style={{ width: `${(value / max) * 100}%` }} />
        </div>
        <span className="w-12 text-right tabular-nums text-ink">{text}</span>
      </div>
    </div>
  );
}

/** Relative luminance of a hex color (0–1), to order swatches dark to light. */
function lightness(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
