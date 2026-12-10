"""
filmlab · palette ETL (PRD v1.2, "Paleta" level)

From a folder of official press stills per film (15–20 images), computes:
  - palette: up to 5 characteristic colors (option B: area x vividness), with their share
  - avgBrightness (CIE L*, 0-100) and avgSaturation (CIE chroma C*, 0-100) across stills
  - per-still characteristic color (for QA)

Only derived numbers are written. Images stay in data/stills/ (never committed).

Usage:
  python etl/palette_metrics.py                 # every folder in data/stills/
  python etl/palette_metrics.py --only cannes-2025-alpha
  python etl/palette_metrics.py --init          # create one empty folder per competition film
Output: data/palettes/<film-id>.json
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from visual_metrics import (  # noqa: E402  (shared color science + ffmpeg setup)
    CHROMA_WEIGHT, MIN_ACCENT_SHARE, SHADOW_L, color_clusters, letterbox_rows, rgb_to_lab, to_hex,
)

STILLS_DIR = Path("data/stills")
OUT_DIR = Path("data/palettes")
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp"}
SAMPLE_WIDTH = 240
PALETTE_SIZE = 5
MIN_STILLS = 8


def load_image(path: Path, width: int = SAMPLE_WIDTH) -> np.ndarray | None:
    """Decode with ffmpeg (no extra dependency), scaled to `width`, float RGB 0-1."""
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
         "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    try:
        w0, h0 = (int(x) for x in probe.stdout.strip().split(",")[:2])
    except ValueError:
        return None
    h = max(2, int(round(h0 * width / w0 / 2)) * 2)
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-frames:v", "1", "-vf", f"scale={width}:{h}",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], capture_output=True)
    if p.returncode != 0 or len(p.stdout) != width * h * 3:
        return None
    return np.frombuffer(p.stdout, np.uint8).reshape(h, width, 3).astype(np.float32) / 255.0


def crop_bars(img: np.ndarray) -> np.ndarray:
    top, bottom = letterbox_rows([img])
    return img[top:img.shape[0] - bottom] if (top or bottom) else img


def analyse(film_id: str, folder: Path) -> dict:
    files = sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_EXT)
    images, unreadable = [], []
    for f in files:
        img = load_image(f)
        if img is None:
            unreadable.append(f.name)
        else:
            images.append((f.name, crop_bars(img)))
    if not images:
        raise RuntimeError("no readable images in the folder")

    per_still, pools = [], []
    for name, img in images:
        px = img.reshape(-1, 3)
        top = color_clusters(px, seed=len(per_still))[0]
        lab = rgb_to_lab(px)
        per_still.append({"file": name, "hex": to_hex(top["rgb"]),
                          "brightness": round(float(lab[:, 0].mean()), 1),
                          "saturation": round(float(min(100, np.hypot(lab[:, 1], lab[:, 2]).mean())), 1)})
        pools.append(px)

    # Every still weighs the same in the palette, whatever its resolution.
    rng = np.random.default_rng(0)
    per = max(1, 60000 // len(pools))
    pool = np.concatenate([p[rng.choice(len(p), min(per, len(p)), replace=False)] for p in pools])
    clusters = color_clusters(pool, k=8, seed=0)
    palette = [{"hex": to_hex(c["rgb"]), "share": round(c["share"], 3), "chroma": round(c["chroma"], 1)}
               for c in clusters if c["score"] > 0][:PALETTE_SIZE]

    warnings = []
    if len(images) < MIN_STILLS:
        warnings.append(f"only {len(images)} stills; {MIN_STILLS}+ recommended (15-20 ideal)")
    if unreadable:
        warnings.append(f"unreadable files: {', '.join(unreadable)}")

    return {
        "filmId": film_id,
        "computedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "press stills",
        "method": {
            "palette": f"k-means (k=8) in Lab over all stills (each still weighted equally; pixels below L* {SHADOW_L} ignored); "
                       f"ranked by sqrt(share) x (1 + chroma/{CHROMA_WEIGHT:g}); clusters under {MIN_ACCENT_SHARE:.0%} excluded; near-identical merged",
            "brightness": "mean CIE L* (0-100) across stills",
            "saturation": "mean CIE chroma C* (0-100) across stills",
        },
        "stills": len(images),
        "palette": palette,
        "avgBrightness": round(float(np.mean([s["brightness"] for s in per_still])), 1),
        "avgSaturation": round(float(np.mean([s["saturation"] for s in per_still])), 1),
        "perStill": per_still,
        "warnings": warnings,
    }


def slug(s: str) -> str:
    import re
    import unicodedata
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def init_folders(tmdb_json: Path) -> int:
    """One folder per film, named with its film_id, so stills can be dropped in by hand."""
    films = json.loads(tmdb_json.read_text(encoding="utf-8"))["films"]
    made = 0
    for f in films:
        d = STILLS_DIR / f"{slug(f['festival'])}-{f['edition']}-{slug(f['title'])}"
        if not d.exists():
            d.mkdir(parents=True)
            made += 1
    print(f"{made} new folders in {STILLS_DIR}/ ({len(films)} films). Put 15-20 press stills in each.")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", help="process just this film_id (folder name in data/stills/)")
    ap.add_argument("--init", nargs="?", const="all",
                    help="create empty folders for every film in a TMDB list (default: every year)")
    a = ap.parse_args()
    if a.init:
        lists = sorted(Path("data/tmdb").glob("competitions-*.json")) if a.init == "all" else [Path(a.init)]
        for lst in lists:
            init_folders(lst)
        return 0
    if not STILLS_DIR.exists():
        print(f"Missing {STILLS_DIR}/. Create one folder per film inside it.")
        return 1
    folders = sorted(d for d in STILLS_DIR.iterdir()
                     if d.is_dir() and (not a.only or d.name == a.only) and any(d.iterdir()))
    if not folders:
        print("No film folders with images in data/stills/ yet.")
        return 1
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    failed = 0
    for d in folders:
        try:
            r = analyse(d.name, d)
            (OUT_DIR / f"{d.name}.json").write_text(json.dumps(r, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
            pal = " ".join(c["hex"] for c in r["palette"])
            print(f"{d.name}: {r['stills']} stills · palette {pal}" + (f" · WARNING {'; '.join(r['warnings'])}" if r["warnings"] else ""))
        except Exception as e:
            print(f"{d.name}: FAILED {e}")
            failed += 1
    print(f"\nDone: {len(folders) - failed} ok, {failed} failed. Results in {OUT_DIR}/")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
