"use client";

import { rememberExplorerView } from "@/lib/explorer-view";
import type { Insight } from "@/lib/insights";
import { Section } from "./Section";

interface FamilyPart { key: string; label: string; pct: number; hex: string }

// Findings computed from the data. Those with params configure the explorer (its state lives in the URL).
export function DataInsights({ items, families, scope }: { items: Insight[]; families: FamilyPart[]; scope: string }) {
  function open(params: Record<string, string>) {
    const qs = new URLSearchParams(params).toString();
    window.history.replaceState(null, "", `?${qs}`);
    rememberExplorerView(qs);
    document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <Section
      id="insights"
      title="What the data says"
      intro={`Patterns across the ${scope} competitions. Read from still images: a tendency, not a verdict.`}
    >
      <div className="rounded-md bg-white p-5">
        <p className="text-sm text-ink-soft">Share of all palettes by color family</p>
        <div className="mt-3 flex h-12 gap-[2px] overflow-hidden rounded-sm">
          {families.map((p) => (
            <div key={p.key} className="h-full" style={{ flex: p.pct, backgroundColor: p.hex }} aria-hidden="true" />
          ))}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-6 text-sm text-ink tabular-nums">
          {families.map((p) => (
            <li key={p.key}>
              {p.label} {p.pct}%
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((f) => (
          <li key={f.title} className="flex flex-col rounded-md border border-rule bg-white p-5">
            <h3 className="font-medium text-ink">{f.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">{f.body}</p>
            {f.params && (
              <button
                type="button"
                onClick={() => open(f.params!)}
                className="mt-3 self-start text-sm text-ink underline underline-offset-4 hover:opacity-80"
              >
                Show on the chart
              </button>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
