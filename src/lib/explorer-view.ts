// Remembers the last explorer view (its URL query) for this browser tab,
// so "Back to explorer" on a film page restores axes, filters and selection.
const KEY = "filmlab:explorer-view";

export function rememberExplorerView(query: string) {
  try {
    sessionStorage.setItem(KEY, query);
  } catch {
    // storage unavailable (private mode, blocked): back link falls back to "/"
  }
}

export function lastExplorerHref(): string {
  try {
    const q = sessionStorage.getItem(KEY);
    return q ? `/?${q}` : "/";
  } catch {
    return "/";
  }
}
