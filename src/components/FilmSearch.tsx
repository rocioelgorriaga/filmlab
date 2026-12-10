"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { Film } from "@/types/film";

// Autocomplete by title or director (PRD 4.3). Accessible combobox:
// arrows move, Enter picks, Escape closes.
const MAX_RESULTS = 8;

function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function search(films: Film[], query: string): Film[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { film: Film; score: number }[] = [];
  for (const film of films) {
    const title = normalize(film.title);
    const director = normalize(film.director);
    let score = -1;
    if (title.startsWith(q)) score = 0;
    else if (title.split(" ").some((w) => w.startsWith(q))) score = 1;
    else if (director.startsWith(q) || director.split(" ").some((w) => w.startsWith(q))) score = 2;
    else if (title.includes(q) || director.includes(q)) score = 3;
    if (score >= 0) scored.push({ film, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.film.title.localeCompare(b.film.title))
    .slice(0, MAX_RESULTS)
    .map((s) => s.film);
}

export function FilmSearch({ films, onPick }: { films: Film[]; onPick: (film: Film) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => search(films, query), [films, query]);
  const showList = open && query.trim().length > 0;

  function pick(film: Film) {
    onPick(film);
    setQuery("");
    setOpen(false);
    input.current?.blur();
  }

  return (
    <div className="relative w-full sm:max-w-md">
      <label htmlFor={`${listId}-input`} className="text-sm text-ink-soft">
        Find a film or director
      </label>
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${results[active].id}` : undefined}
        autoComplete="off"
        placeholder="e.g. Blue Garden, Varga"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            pick(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="mt-1 w-full rounded-md border border-rule bg-white px-3 py-2 text-ink placeholder:text-ink-soft/70"
      />

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-md border border-rule bg-white py-1 text-sm shadow-sm"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-ink-soft">No films match &ldquo;{query.trim()}&rdquo;. Try a title or a director&rsquo;s name.</li>
          ) : (
            results.map((f, i) => (
              <li
                key={f.id}
                id={`${listId}-${f.id}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(f)}
                className={`cursor-pointer px-3 py-2 ${i === active ? "bg-paper" : ""}`}
              >
                <span className="text-ink">{f.title}</span>
                <span className="block text-ink-soft">
                  {f.director}, {f.festival} {f.edition}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
