// Remembers the last explorer view (page + URL query) for this browser tab,
// so "Back" on a film page returns to the same year, axes, filters and selection.
const KEY = "filmlab:explorer-view";

export function rememberExplorerView(query: string) {
  try {
    sessionStorage.setItem(KEY, `${window.location.pathname}${query ? `?${query}` : ""}`);
  } catch {
    // storage unavailable (private mode, blocked): back link falls back to "/"
  }
}

export function lastExplorerHref(): string {
  try {
    return sessionStorage.getItem(KEY) || "/";
  } catch {
    return "/";
  }
}
