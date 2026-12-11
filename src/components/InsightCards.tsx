"use client";

import { rememberExplorerView } from "@/lib/explorer-view";
import type { Insight, Lens } from "@/lib/insights";

const LENS_LABEL: Record<Lens, string> = { color: "Color", length: "Length", language: "Language", countries: "Countries" };

// Findings computed from the data. Those with params configure the explorer (its state lives in the URL).
export function InsightCards({ items, showLens = false }: { items: Insight[]; showLens?: boolean }) {
  function open(params: Record<string, string>) {
    const qs = new URLSearchParams(params).toString();
    window.history.replaceState(null, "", `?${qs}`);
    rememberExplorerView(qs);
    document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((f) => (
        <li key={f.title} className="flex flex-col rounded-md border border-rule bg-white p-5">
          {showLens && <p className="text-xs tracking-wide text-ink-soft uppercase">{LENS_LABEL[f.lens]}</p>}
          <h3 className={`font-medium text-ink ${showLens ? "mt-1" : ""}`}>{f.title}</h3>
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
  );
}
