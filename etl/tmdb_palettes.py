"""
filmlab · Paletas desde imágenes de TMDB (nivel Paleta, PRD v1.2)

For every film in data/tmdb/competitions-2025.json:
  1. asks TMDB for its backdrops without text (mostly frames from the film),
  2. downloads up to 20 to a temporary folder (w780 size),
  3. computes the palette with the same method as press stills,
  4. deletes the images. Only data/palettes/<film_id>.json is kept.

Films that already have a palette from press stills (source "press stills") are skipped,
since hand-picked official stills take precedence.

Usage: TMDB_API_KEY=... python etl/tmdb_palettes.py [--only <film_id>] [--force]
Attribution: "This product uses the TMDB API but is not endorsed or certified by TMDB."
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from palette_metrics import OUT_DIR, analyse, slug  # noqa: E402

API = os.environ.get("TMDB_API_BASE", "https://api.themoviedb.org/3")
IMG = os.environ.get("TMDB_IMAGE_BASE", "https://image.tmdb.org/t/p/w780")
MAX_IMAGES = 20
MIN_IMAGES = 8


def tmdb_get(path: str, key: str, **params) -> dict:
    headers = {"accept": "application/json"}
    if key.startswith("eyJ"):
        headers["authorization"] = f"Bearer {key}"
    else:
        params["api_key"] = key
    url = f"{API}{path}?{urllib.parse.urlencode(params)}"
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(1 + attempt)
                continue
            if e.code == 401:
                raise SystemExit("TMDB rejected the key (401). Check the TMDB_API_KEY secret.")
            raise
    raise RuntimeError(f"TMDB kept rate-limiting {path}")


def pick_backdrops(images: dict) -> list[dict]:
    """Textless backdrops first (iso_639_1 null), best voted and widest first."""
    bds = images.get("backdrops", [])
    textless = [b for b in bds if not b.get("iso_639_1")]
    chosen = textless if len(textless) >= MIN_IMAGES else bds
    chosen = sorted(chosen, key=lambda b: (b.get("vote_count", 0), b.get("vote_average", 0), b.get("width", 0)), reverse=True)
    return chosen[:MAX_IMAGES]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", action="append", help="TMDB list(s); default: every data/tmdb/competitions-*.json")
    ap.add_argument("--only")
    ap.add_argument("--force", action="store_true", help="recompute even if a palette exists")
    a = ap.parse_args()
    key = os.environ.get("TMDB_API_KEY", "").strip()
    if not key:
        print("Missing TMDB_API_KEY.")
        return 1

    lists = a.list or sorted(str(p) for p in Path("data/tmdb").glob("competitions-*.json"))
    films = [f for lst in lists for f in json.loads(Path(lst).read_text(encoding="utf-8"))["films"]]
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    summary = []
    for f in films:
        fid = f"{slug(f['festival'])}-{f['edition']}-{slug(f['title'])}"
        if a.only and fid != a.only:
            continue
        out = OUT_DIR / f"{fid}.json"
        if out.exists() and not a.force:
            prev = json.loads(out.read_text(encoding="utf-8"))
            if prev.get("source") == "press stills" or prev.get("stills", 0) >= MIN_IMAGES:
                summary.append((fid, "kept", prev.get("stills", 0)))
                continue
        # A "low" match (director doesn't match) is probably another film: never use its images
        if not f.get("tmdb") or f.get("match") == "low":
            summary.append((fid, "no tmdb id", 0))
            continue
        imgs = tmdb_get(f"/movie/{f['tmdb']['id']}/images", key, include_image_language="null,en")
        picks = pick_backdrops(imgs)
        if not picks:
            summary.append((fid, "no images", 0))
            continue
        tmp = Path(tempfile.mkdtemp(prefix="filmlab-"))
        try:
            for i, b in enumerate(picks):
                urllib.request.urlretrieve(f"{IMG}{b['file_path']}", tmp / f"{i:02d}{Path(b['file_path']).suffix}")
                time.sleep(0.05)
            r = analyse(fid, tmp)
            r["source"] = "TMDB backdrops"
            r["tmdbId"] = f["tmdb"]["id"]
            r["perStill"] = [{**s, "file": picks[int(s["file"][:2])]["file_path"]} for s in r["perStill"]]
            out.write_text(json.dumps(r, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
            summary.append((fid, "ok" if r["stills"] >= MIN_IMAGES else "few images", r["stills"]))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)   # images never persist
        print(f"{fid}: {summary[-1][1]} ({summary[-1][2]} images)")

    lines = ["# Paletas desde TMDB", "", "| Película | Estado | Imágenes |", "| --- | --- | --- |"]
    lines += [f"| {fid} | {st} | {n} |" for fid, st, n in summary]
    ok = sum(1 for _, st, _ in summary if st in ("ok", "kept"))
    lines += ["", f"Con {MIN_IMAGES}+ imágenes: {ok} de {len(summary)}.", "",
              "This product uses the TMDB API but is not endorsed or certified by TMDB."]
    (OUT_DIR / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\n{ok} of {len(summary)} films with {MIN_IMAGES}+ images. See {OUT_DIR}/README.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
