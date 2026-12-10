import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
      <Link href="/" className="font-display text-lg font-semibold tracking-tight">
        filmlab
      </Link>
      <span className="text-sm text-ink-soft">Prototype in progress</span>
    </header>
  );
}
