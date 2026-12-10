const SECTIONS = [
  { id: "how-to-read", label: "How to read" },
  { id: "insights", label: "What the data says" },
  { id: "explorer", label: "Explore" },
  { id: "festivals", label: "Festivals" },
  { id: "awards", label: "Awards" },
  { id: "guess", label: "Guess the film" },
  { id: "palettes", label: "All palettes" },
];

export function SectionNav() {
  return (
    <nav aria-label="Sections" className="mx-auto w-full max-w-5xl px-6">
      <ul className="flex gap-x-5 gap-y-2 overflow-x-auto border-y border-rule py-3 text-sm whitespace-nowrap">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className="text-ink-soft hover:text-ink">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
