"use client";

import { rememberExplorerView } from "@/lib/explorer-view";
import type { Finding } from "@/lib/insights";

// Each finding sets the explorer (its view lives in the URL) and scrolls to it.
export function Findings({ items }: { items: Finding[] }) {
  function open(params: Record<string, string>) {
    const qs = new URLSearchParams(params).toString();
    window.history.replaceState(null, "", `?${qs}`);
    rememberExplorerView(qs);
    document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <section aria-labelledby="findings-title" className="mx-auto w-full max-w-5xl px-6 pb-12">
      <h2 id="findings-title" className="font-display text-2xl font-medium tracking-tight">
        Start here
      </h2>
      <p className="mt-1 text-sm text-ink-soft">What the 2025 competitions look like, read from their still images.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {items.map((f) => (
          <li key={f.title}>
            <button
              type="button"
              onClick={() => open(f.params)}
              className="h-full w-full rounded-md border border-rule bg-white p-5 text-left hover:border-ink-soft"
            >
              <span className="block font-medium text-ink">{f.title}</span>
              <span className="mt-2 block text-sm leading-6 text-ink-soft">{f.body}</span>
              <span className="mt-3 block text-sm text-ink underline underline-offset-4">Show on the chart</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
