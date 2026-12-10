"""
filmlab · visual metrics ETL (PRD v1.1, section 6.2)

Computes, from a LOCAL video file you have the right to process:
  - 48 segments: dominant color (HEX) and brightness (CIE L*, 0-100)
  - film-level: mean brightness, mean saturation, color variation
  - ASL (average shot length, seconds) via cut detection (optional, slower)

Only derived numbers are written. No frame is ever saved to disk.

Requirements: `pip install -r etl/requirements.txt` (includes ffmpeg via static-ffmpeg).

Usage:
  python etl/visual_metrics.py --film-id <id> --video /path/to/file.mkv [--tmdb-runtime 128] [--no-asl]
  python etl/visual_metrics.py --pilot data/pilot/pilot-2025.csv --videos data/pilot/videos.local.csv
Output: data/pilot/metrics/<film-id>.json
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

try:
    # Uses ffmpeg/ffprobe from PATH if present; otherwise downloads a static build once.
    import static_ffmpeg
    static_ffmpeg.add_paths(weak=True)
except ImportError:
    pass

SEGMENTS = 48
FRAMES_PER_SEGMENT = 8
SAMPLE_WIDTH = 160          # frames are analysed tiny: color, not detail
BLACK_LUMA = 0.06           # a pixel darker than this (0-1) counts as black
BLACK_FRAME_SHARE = 0.85    # a frame with more black pixels than this is skipped (fades, black screens)
KMEANS_K = 6
CHROMA_WEIGHT = 20.0        # option B: a cluster with chroma 20 counts double its area
MIN_ACCENT_SHARE = 0.05     # a color must cover at least 5% of the lit pixels to be chosen
MERGE_DELTA_E = 10.0        # clusters closer than this (CIE76) are one color to the eye
SHADOW_L = 12.0             # pixels darker than this (CIE L*) are ignored when picking the dominant color
MIN_LIT_SHARE = 0.15        # ...unless fewer than this share of pixels is lit (a truly dark segment)
OUT_DIR = Path("data/pilot/metrics")


# ---------------- ffmpeg helpers ----------------
def probe(video: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height:format=duration", "-of", "json", str(video)],
        check=True, capture_output=True, text=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    return {"duration": float(d["format"]["duration"]), "width": int(s["width"]), "height": int(s["height"])}


def grab_frame(video: Path, t: float, w: int, h: int) -> np.ndarray | None:
    """One frame at time t, scaled to w x h, as float RGB in 0-1. Kept in memory only."""
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1",
         "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
        capture_output=True)
    if p.returncode != 0 or len(p.stdout) != w * h * 3:
        return None
    return np.frombuffer(p.stdout, np.uint8).reshape(h, w, 3).astype(np.float32) / 255.0


# ---------------- color science ----------------
def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB (0-1, ...x3) -> CIE L*a*b* (D65)."""
    lin = srgb_to_linear(rgb)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = lin @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], axis=-1)


def luma(rgb: np.ndarray) -> np.ndarray:
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def hsv_saturation(rgb: np.ndarray) -> np.ndarray:
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    return np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0.0)


def color_clusters(pixels: np.ndarray, k: int = KMEANS_K, iters: int = 12, seed: int = 0) -> list[dict]:
    """k-means in Lab space over lit pixels. Returns clusters with their sRGB color,
    share of pixels, chroma and a 'characteristic' score, best first.
    Deep shadows are left out: otherwise dark backgrounds win almost everywhere."""
    lab = rgb_to_lab(pixels)
    lit = lab[:, 0] >= SHADOW_L
    if lit.mean() >= MIN_LIT_SHARE:
        pixels, lab = pixels[lit], lab[lit]
    if len(lab) > 60000:                      # subsample big pools (many stills): same result, much faster
        idx = np.random.default_rng(seed).choice(len(lab), 60000, replace=False)
        pixels, lab = pixels[idx], lab[idx]
    k = min(k, len(lab))
    rng = np.random.default_rng(seed)
    centers = lab[rng.choice(len(lab), size=k, replace=False)]
    for _ in range(iters):
        d = ((lab[:, None, :] - centers[None, :, :]) ** 2).sum(-1)
        labels = d.argmin(1)
        for j in range(k):
            sel = labels == j
            if sel.any():
                centers[j] = lab[sel].mean(0)
    # Merge clusters the eye can't tell apart (k-means happily splits one wall into 4 beiges).
    groups: list[dict] = []
    for j in np.argsort(-np.bincount(labels, minlength=k)):
        sel = labels == j
        if not sel.any():
            continue
        for g in groups:
            if np.linalg.norm(g["lab"] - centers[j]) < MERGE_DELTA_E:
                g["sel"] |= sel
                break
        else:
            groups.append({"lab": centers[j].copy(), "sel": sel.copy()})
    out = []
    for g in groups:
        sel = g["sel"]
        share = float(sel.mean())
        mean_lab = lab[sel].mean(0)
        chroma = float(np.hypot(mean_lab[1], mean_lab[2]))
        # Option B ("characteristic color"): area weighted by vividness, so a strong
        # accent can beat a large neutral wall. Clusters under MIN_ACCENT_SHARE never win
        # (avoids crowning a tiny speck).
        # sqrt(share) so area has diminishing returns: a vivid accent covering ~15% can beat
        # a neutral background covering ~85%, but a 5% speck cannot.
        score = np.sqrt(share) * (1 + chroma / CHROMA_WEIGHT) if share >= MIN_ACCENT_SHARE else 0.0
        out.append({"rgb": pixels[sel].mean(0), "share": share, "chroma": chroma, "score": score})
    return sorted(out, key=lambda c: (c["score"], c["share"]), reverse=True)


def dominant_color(pixels: np.ndarray, k: int = KMEANS_K, iters: int = 12, seed: int = 0) -> np.ndarray:
    """The segment's color for the fingerprint: the characteristic cluster (option B)."""
    return color_clusters(pixels, k=k, iters=iters, seed=seed)[0]["rgb"]


def to_hex(rgb: np.ndarray) -> str:
    r, g, b = (np.clip(rgb, 0, 1) * 255).round().astype(int)
    return f"#{r:02x}{g:02x}{b:02x}"


# ---------------- letterbox ----------------
def letterbox_rows(frames: list[np.ndarray]) -> tuple[int, int]:
    """Rows to crop top/bottom: rows that are black in (almost) every sampled frame."""
    rows = np.stack([luma(f).mean(1) for f in frames])     # frames x height
    dark = (rows < BLACK_LUMA).mean(0) > 0.9                 # dark in >90% of frames
    h = len(dark)
    top = 0
    while top < h // 3 and dark[top]:
        top += 1
    bottom = 0
    while bottom < h // 3 and dark[h - 1 - bottom]:
        bottom += 1
    return top, bottom


# ---------------- ASL ----------------
def average_shot_length(video: Path, duration: float, detector: str = "adaptive", luma_only: bool = False) -> tuple[float, int]:
    """AdaptiveDetector tolerates camera motion better; 'content' is the classic one.
    luma_only=True for black & white films: hue and saturation carry no signal there,
    and averaging them in dilutes every cut until most are missed.
    Validate against known values on the pilot before trusting the numbers."""
    from scenedetect import AdaptiveDetector, ContentDetector, SceneManager, open_video
    stream = open_video(str(video))
    sm = SceneManager()
    sm.auto_downscale = True
    sm.add_detector(AdaptiveDetector(luma_only=luma_only) if detector == "adaptive" else ContentDetector(luma_only=luma_only))
    sm.detect_scenes(stream, show_progress=True)
    shots = max(1, len(sm.get_scene_list()))
    return round(duration / shots, 1), shots


# ---------------- main analysis ----------------
def analyse(film_id: str, video: Path, tmdb_runtime: float | None, with_asl: bool, detector: str = "adaptive",
            compare: bool = False) -> dict:
    t0 = time.time()
    info = probe(video)
    dur = info["duration"]
    w = SAMPLE_WIDTH
    h = max(2, int(round(info["height"] * w / info["width"] / 2)) * 2)
    print(f"{film_id}: {dur / 60:.1f} min, {info['width']}x{info['height']}")

    # sample frame times: FRAMES_PER_SEGMENT evenly inside each segment
    seg_len = dur / SEGMENTS
    times = [[seg_len * (s + (i + 0.5) / FRAMES_PER_SEGMENT) for i in range(FRAMES_PER_SEGMENT)] for s in range(SEGMENTS)]
    frames: list[list[np.ndarray]] = []
    for s, ts in enumerate(times):
        seg_frames = [f for f in (grab_frame(video, t, w, h) for t in ts) if f is not None]
        frames.append(seg_frames)
        print(f"\r  sampling frames: segment {s + 1}/{SEGMENTS}", end="", flush=True)
    print()

    all_frames = [f for seg in frames for f in seg]
    if not all_frames:
        raise RuntimeError("ffmpeg could not read any frame from this file.")
    top, bottom = letterbox_rows(all_frames)

    segments, skipped, sats = [], 0, []
    for s, seg in enumerate(frames):
        usable = []
        for f in seg:
            f = f[top:f.shape[0] - bottom] if (top or bottom) else f
            if (luma(f) < BLACK_LUMA).mean() > BLACK_FRAME_SHARE:
                skipped += 1
                continue
            usable.append(f)
        if not usable:                     # whole segment black (fade, credits): keep it honest
            usable = [f[top:f.shape[0] - bottom] if (top or bottom) else f for f in seg]
        px = np.concatenate([u.reshape(-1, 3) for u in usable])
        dom = dominant_color(px, seed=s)
        L = float(rgb_to_lab(px)[..., 0].mean())  # brightness over all pixels, shadows included
        lab_px = rgb_to_lab(px)
        sats.append(float(min(100.0, np.hypot(lab_px[..., 1], lab_px[..., 2]).mean())))
        segments.append({"index": s + 1, "hex": to_hex(dom), "brightness": round(L, 1)})

    # color variation: mean change of hue/chroma (a*, b*) between consecutive dominant colors.
    # Lightness is left out on purpose: it already has its own curve, and including it
    # made black & white films score higher "color" variation than color films.
    labs = rgb_to_lab(np.array([[int(sg["hex"][i:i + 2], 16) / 255 for i in (1, 3, 5)] for sg in segments]))
    steps = np.linalg.norm(np.diff(labs[:, 1:], axis=0), axis=1)
    color_variation = round(float(min(100.0, steps.mean())), 1)

    result = {
        "filmId": film_id,
        "computedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "method": {
            "segments": SEGMENTS, "framesPerSegment": FRAMES_PER_SEGMENT, "sampleWidth": SAMPLE_WIDTH,
            "brightness": "mean CIE L* (0-100)", "saturation": "mean CIE chroma C* (0-100)",
            "colorVariation": "mean a*b* distance between consecutive segment colors (capped at 100)",
            "dominantColor": f"characteristic color: of {KMEANS_K} k-means clusters in Lab (pixels below L* {SHADOW_L} ignored), highest sqrt(share) x (1 + chroma/{CHROMA_WEIGHT:g}) among clusters >= {MIN_ACCENT_SHARE:.0%}, near-identical clusters merged",
            "asl": f"PySceneDetect {detector} detector, duration / number of shots" if with_asl else None,
        },
        "video": {"durationMin": round(dur / 60, 1), "width": info["width"], "height": info["height"],
                  "letterboxRows": {"top": top, "bottom": bottom, "ofHeight": h}},
        "qa": {
            "framesSampled": len(all_frames),
            "framesSkippedAsBlack": skipped,
            "runtimeDiffVsTmdbMin": round(dur / 60 - tmdb_runtime, 1) if tmdb_runtime else None,
        },
        "avgBrightness": round(float(np.mean([s["brightness"] for s in segments])), 1),
        "avgSaturation": round(float(np.mean(sats)), 1),
        "colorVariation": color_variation,
        "asl": None,
        "shots": None,
        "segments": segments,
    }

    if with_asl:
        bw = result["avgSaturation"] < 2.0
        result["method"]["aslLumaOnly"] = bw
        print(f"  detecting cuts ({detector}{', luma only: black & white' if bw else ''}; full pass, this takes a while)…")
        result["asl"], result["shots"] = average_shot_length(video, dur, detector, luma_only=bw)
        if compare:
            other = "content" if detector == "adaptive" else "adaptive"
            print(f"  comparing with the {other} detector (another full pass)…")
            asl2, shots2 = average_shot_length(video, dur, other, luma_only=bw)
            result["aslCandidates"] = {detector: {"asl": result["asl"], "shots": result["shots"]},
                                       other: {"asl": asl2, "shots": shots2}}

    result["qa"]["secondsElapsed"] = round(time.time() - t0)
    diff = result["qa"]["runtimeDiffVsTmdbMin"]
    if diff is not None and abs(diff) > 5:
        print(f"  WARNING: file is {diff:+.1f} min vs TMDB runtime. Is it the complete film?")
    return result


def write(result: dict) -> Path:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / f"{result['filmId']}.json"
    path.write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return path


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--film-id")
    ap.add_argument("--video", type=Path)
    ap.add_argument("--tmdb-runtime", type=float)
    ap.add_argument("--pilot", type=Path, help="pilot CSV (film_id, tmdb_runtime_min, …)")
    ap.add_argument("--videos", type=Path, help="local CSV mapping film_id -> video_path (not committed)")
    ap.add_argument("--no-asl", action="store_true", help="skip cut detection (much faster)")
    ap.add_argument("--only", help="with --pilot: process just this film_id")
    ap.add_argument("--detector", choices=["adaptive", "content"], default="adaptive", help="cut detector for ASL")
    ap.add_argument("--asl-compare", action="store_true", help="also run the other detector and store both (pilot validation)")
    a = ap.parse_args()

    jobs: list[tuple[str, Path, float | None]] = []
    if a.pilot:
        if not a.videos or not a.videos.exists():
            print("Missing --videos CSV (copy data/pilot/videos.local.example.csv to data/pilot/videos.local.csv).")
            return 1
        paths = {r["film_id"]: r["video_path"].strip() for r in csv.DictReader(a.videos.open(encoding="utf-8"))}
        for r in csv.DictReader(a.pilot.open(encoding="utf-8")):
            if a.only and r["film_id"] != a.only:
                continue
            vp = paths.get(r["film_id"], "")
            if not vp:
                print(f"skip {r['film_id']}: no video_path")
                continue
            jobs.append((r["film_id"], Path(vp).expanduser(), float(r["tmdb_runtime_min"]) if r.get("tmdb_runtime_min") else None))
    elif a.film_id and a.video:
        jobs.append((a.film_id, a.video, a.tmdb_runtime))
    else:
        ap.print_help()
        return 1

    failed = 0
    for film_id, video, runtime in jobs:
        if not video.exists():
            print(f"skip {film_id}: file not found: {video}")
            failed += 1
            continue
        try:
            out = write(analyse(film_id, video, runtime, with_asl=not a.no_asl, detector=a.detector, compare=a.asl_compare))
            print(f"  wrote {out}")
        except Exception as e:  # keep going with the rest of the pilot
            print(f"  FAILED {film_id}: {e}")
            failed += 1
    print(f"\nDone: {len(jobs) - failed} ok, {failed} failed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
