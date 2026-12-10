import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-5xl border-t border-rule px-6 py-5 text-sm text-ink-soft">
      <p>
        An interactive lab for comparing films by what you can see.{" "}
        <Link href="/about" className="underline underline-offset-4 hover:text-ink">
          About the data
        </Link>
      </p>
      <p className="mt-2 text-xs">
        Film metadata and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
    </footer>
  );
}
