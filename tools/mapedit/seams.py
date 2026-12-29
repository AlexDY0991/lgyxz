"""Joins the sixteen pieces of a large map so that no straight line shows.

Every piece was painted on its own, so neighbours disagree a little about
colour where they meet. Each side gives way by half of the difference, less
and less further in, and the last few pixels are blended across the line.

  python tools/mapedit/seams.py 30 40 52 53          measure and mend
  python tools/mapedit/seams.py --check 30 40 52 53  measure only

Needs numpy, scipy and pillow. Run it once on freshly painted pieces: a
second run finds almost nothing left to do.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

ROOT = Path(__file__).resolve().parents[2] / 'public'
N, REACH, BLEND = 4, 110, 14


def step(a, b):
    """How far the two rows of pixels at a join are apart, on average."""
    return float(np.abs(gaussian_filter1d(a - b, 6, axis=0)).mean())


def ease(a, b):
    """a's last rows and b's first rows (rows run away from the join)."""
    d = np.arange(REACH, dtype=np.float32)[:, None, None]
    fall = np.exp(-(d / (REACH * .42)) ** 2) * (1 - d / REACH)
    gap = gaussian_filter1d(b[:10].mean(0) - a[:10].mean(0), 14, axis=0, mode='nearest')[None] * .5
    a = a + gap * fall
    b = b - gap * fall
    w = .5 * np.clip(1 - d / BLEND, 0, 1) ** 1.5
    return a * (1 - w) + b * w, b * (1 - w) + a * w


def mend(n, write):
    path = lambda c, r: ROOT / f'land{n}_{c}_{r}.webp'
    t = {(c, r): np.asarray(Image.open(path(c, r)).convert('RGB')).astype(np.float32) for c in range(N) for r in range(N)}
    before, after = [], []
    for c in range(N - 1):
        for r in range(N):
            L, R = t[c, r], t[c + 1, r]
            a, b = L[:, ::-1][:, :REACH].swapaxes(0, 1), R[:, :REACH].swapaxes(0, 1)
            before.append(step(a[0], b[0])); a, b = ease(a, b); after.append(step(a[0], b[0]))
            L[:, -REACH:] = a.swapaxes(0, 1)[:, ::-1]; R[:, :REACH] = b.swapaxes(0, 1)
    for c in range(N):
        for r in range(N - 1):
            U, D = t[c, r], t[c, r + 1]
            a, b = U[::-1][:REACH], D[:REACH]
            before.append(step(a[0], b[0])); a, b = ease(a, b); after.append(step(a[0], b[0]))
            U[-REACH:] = a[::-1]; D[:REACH] = b
    if write:
        def save(k):
            Image.fromarray(np.clip(t[k] + .5, 0, 255).astype(np.uint8)).save(path(*k), 'WEBP', quality=84, method=5)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(save, t))
    print(f'map {n}: joins off by {np.mean(before):.1f} -> {np.mean(after):.1f} (worst {max(before):.1f} -> {max(after):.1f})')


if __name__ == '__main__':
    args = sys.argv[1:]
    for n in [a for a in args if a.isdigit()]:
        mend(int(n), '--check' not in args)
