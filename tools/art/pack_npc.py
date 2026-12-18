"""Cut a painted NPC out of a flat magenta (#FF00FF) background and pack it
for the game: 384 x 576, feet 14 px above the bottom, one shared scale.

Magenta connected to the border or to a near-exact key pixel is removed, so
purple clothing inside the figure stays. Edge pixels are unmixed from the magenta.

  python3 -I tools/art/pack_npc.py raw.png public/npc1.webp [scale]
"""
import sys
import numpy as np
from PIL import Image

W, H, FOOT = 384, 576, 14
KEY = np.array([255, 0, 255], np.float32)


def grow(mask, allowed):
    """Geodesic dilation: spread mask through allowed pixels until it stops."""
    while True:
        m = mask.copy()
        m[1:] |= mask[:-1]; m[:-1] |= mask[1:]; m[:, 1:] |= mask[:, :-1]; m[:, :-1] |= mask[:, 1:]
        m &= allowed
        if (m == mask).all():
            return m
        mask = m


def cut(path):
    im = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    d = np.linalg.norm(im - KEY, axis=2)
    near = d < 150
    seed = np.zeros_like(near)
    seed[0, :] = seed[-1, :] = True; seed[:, 0] = seed[:, -1] = True
    # Holes the figure encloses (between arm and body) start from near-exact key.
    bg = grow(seed & near | (d < 60), near)
    # Alpha: background 0; a thin band next to it fades by colour distance.
    band = np.zeros_like(bg)
    b = bg.copy()
    for _ in range(3):
        n = b.copy(); n[1:] |= b[:-1]; n[:-1] |= b[1:]; n[:, 1:] |= b[:, :-1]; n[:, :-1] |= b[:, 1:]
        band |= n & ~bg; b = n
    a = np.ones(d.shape, np.float32)
    a[bg] = np.clip((d[bg] - 60) / 140, 0, 1)
    a[band] = np.minimum(a[band], np.clip(d[band] / 220, 0, 1))
    # Unmix: observed = a*F + (1-a)*magenta.
    safe = np.maximum(a, 1e-3)[..., None]
    f = np.clip((im - (1 - a[..., None]) * KEY) / safe, 0, 255)
    # Any leftover pink cast on soft pixels: pull red and blue toward green.
    soft = a < .98
    spill = np.minimum(f[..., 0], f[..., 2]) - f[..., 1]
    over = soft & (spill > 30)
    f[over, 0] -= (spill[over] - 30) * .5; f[over, 2] -= (spill[over] - 30) * .5
    a[a < .08] = 0
    return np.dstack([np.clip(f, 0, 255), a * 255]).astype(np.uint8)


def pack(rgba, scale):
    img = Image.fromarray(rgba, 'RGBA')
    ys, xs = np.nonzero(rgba[..., 3] > 20)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    fig = img.crop(box)
    w, h = fig.size
    fig = fig.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (W, H))
    fw, fh = fig.size
    if fw > W or fh > H - FOOT:
        raise SystemExit(f'figure {fw}x{fh} does not fit; lower the scale')
    out.alpha_composite(fig, ((W - fw) // 2, H - FOOT - fh))
    return out


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    scale = float(sys.argv[3]) if len(sys.argv) > 3 else .42
    pack(cut(src), scale).save(dst, quality=92, method=6)
