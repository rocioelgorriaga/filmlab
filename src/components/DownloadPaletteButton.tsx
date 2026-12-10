"use client";

import { exportPaletteCard } from "@/lib/export-png";
import type { Film } from "@/types/film";

export function DownloadPaletteButton({ film }: { film: Film }) {
  return (
    <button
      type="button"
      onClick={() => exportPaletteCard(film)}
      className="rounded-md border border-rule bg-white px-4 py-2 text-sm text-ink hover:bg-paper"
    >
      Download PNG
    </button>
  );
}
