"use client";

import { useRouter } from "next/navigation";

// Switches the whole home between one festival edition and all of them (/2025, /2026, /).
export function YearSelect({ editions, current }: { editions: number[]; current: number | null }) {
  const router = useRouter();
  return (
    <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
      Year
      <select
        value={current ?? "all"}
        onChange={(e) => router.push(e.target.value === "all" ? "/" : `/${e.target.value}`)}
        className="rounded-md border border-rule bg-white px-3 py-2 text-ink"
      >
        <option value="all">All years</option>
        {[...editions].reverse().map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  );
}
