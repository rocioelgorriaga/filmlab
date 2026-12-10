"use client";

import { useRouter } from "next/navigation";
import { lastExplorerHref } from "@/lib/explorer-view";

// Returns to the explorer with the axes, filters and selection the person left it with.
export function BackToExplorer() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push(lastExplorerHref())}
      className="text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
    >
      Back to explorer
    </button>
  );
}
