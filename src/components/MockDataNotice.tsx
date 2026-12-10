import { isMockData } from "@/lib/data";

// Shown on every page while the site runs on simulated data, so nobody
// mistakes invented titles and metrics for real findings.
export function MockDataNotice() {
  if (!isMockData) return null;
  return (
    <p className="bg-ink px-6 py-2 text-center text-sm text-paper">
      Preview with simulated data: titles, directors and metrics are invented.
    </p>
  );
}
