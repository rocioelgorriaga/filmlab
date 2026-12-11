import type { languageStats } from "@/lib/insights";

type Row = ReturnType<typeof languageStats>["rows"][number];

// Three groups only, so they fit the three colorblind-safe slots used across filmlab.
const GROUPS = [
  { key: "host", label: "Host country’s language", color: "#257de0" },
  { key: "english", label: "English", color: "#f47230" },
  { key: "other", label: "Any other language", color: "#00b894" },
] as const;

const pct = (n: number, of: number) => Math.round((n / (of || 1)) * 100);

// One bar per festival split by original language group, with the languages listed below.
export function LanguageChart({ rows }: { rows: Row[] }) {
  return (
    <div className="rounded-md bg-white p-4 sm:p-6">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
        {GROUPS.map((g) => (
          <li key={g.key} className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-sm" style={{ backgroundColor: g.color }} aria-hidden="true" />
            {g.label}
          </li>
        ))}
      </ul>
      <ul className="mt-4">
        {rows.map((r) => (
          <li key={r.festival} className="grid grid-cols-1 gap-2 border-t border-rule/70 py-4 sm:grid-cols-[8rem_1fr_6rem] sm:gap-4">
            <div className="text-sm">
              <span className="font-medium text-ink">{r.label}</span>
              <span className="block text-xs text-ink-soft">
                {r.total} films{r.hostLanguages.length ? ` · ${r.hostLanguages.slice(0, 3).join(", ")}${r.hostLanguages.length > 3 ? "…" : ""}` : ""}
              </span>
            </div>
            <div>
              <div className="flex h-6 gap-[2px] overflow-hidden rounded-sm" aria-hidden="true">
                {GROUPS.map((g) =>
                  r[g.key] > 0 ? (
                    <div
                      key={g.key}
                      className="h-full first:rounded-l-sm last:rounded-r-sm"
                      style={{ flex: r[g.key], backgroundColor: g.color }}
                      title={`${g.label}: ${r[g.key]} of ${r.total}`}
                    />
                  ) : null,
                )}
              </div>
              <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-ink tabular-nums">
                {GROUPS.filter((g) => g.key !== "english" || !r.hostLanguages.includes("English")).map((g) => (
                  <span key={g.key}>
                    <span className="sr-only">{g.label}: </span>
                    <span className="inline-block size-2 rounded-sm align-middle" style={{ backgroundColor: g.color }} aria-hidden="true" />{" "}
                    {pct(r[g.key], r.total)}%
                  </span>
                ))}
              </p>
              <p className="mt-2 text-xs leading-5 text-ink-soft">
                {r.languages.map(([l, n]) => `${l}${n > 1 ? ` ${n}` : ""}`).join(" · ")}
              </p>
            </div>
            <div className="text-sm sm:text-right">
              <span className="font-display text-2xl text-ink tabular-nums">{r.languages.length}</span>
              <span className="ml-1 text-xs text-ink-soft sm:ml-0 sm:block">languages</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
