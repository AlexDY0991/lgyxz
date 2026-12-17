"""Turn a GPT 8-direction sheet (4 x 2 equal cells, order S SE E NE /
N NW W SW) into a game atlas: clears the faint haze around figures, makes the
body fully opaque, takes edge colours from the solid neighbours (no fringe),
and scales each cell down to 5/8 of its size (512 x 576 -> 320 x 360,
768 x 768 -> 480 x 480).

  python3 -I tools/art/pack_sheet.py art/incoming/.../longge_turnaround.png public/sprites/longge_idle.webp
"""
import sys
import numpy as np
from PIL import Image

SCALE = 5 / 8


def box(x, r):
    for ax in (0, 1):
        pad = [(r + 1, r) if i == ax else (0, 0) for i in range(2)]
        c = np.cumsum(np.pad(x, pad, mode='edge'), axis=ax)
        n = c.shape[ax]
        x = (np.take(c, range(2 * r + 1, n), axis=ax) - np.take(c, range(0, n - 2 * r - 1), axis=ax)) / (2 * r + 1)
    return x


def clean(path):
    im = np.array(Image.open(path).convert('RGBA')).astype(np.float32)
    a = im[..., 3]
    a2 = np.where(a < 40, 0, np.where(a >= 235, 255, (a - 40) / 195 * 255))
    solid = (a2 >= 255).astype(np.float32)
    w, acc = solid.copy(), [im[..., ch] * solid for ch in range(3)]
    for _ in range(2):
        w, acc = box(w, 3), [box(x, 3) for x in acc]
    fill = np.stack(acc, -1) / np.maximum(w, 1e-4)[..., None]
    edge = (a2 > 0) & (a2 < 255) & (w > 1e-3)
    im[..., 3] = a2
    im[edge, :3] = fill[edge]
    im[a2 == 0, :3] = 0
    return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA')


def main(src, dst):
    sheet = clean(src)
    CELL_W, CELL_H = sheet.width // 4, sheet.height // 2
    OUT_W, OUT_H = round(CELL_W * SCALE), round(CELL_H * SCALE)
    atlas = Image.new('RGBA', (OUT_W * 4, OUT_H * 2))
    for r in range(2):
        for k in range(4):
            cell = sheet.crop((k * CELL_W, r * CELL_H, (k + 1) * CELL_W, (r + 1) * CELL_H))
            atlas.paste(cell.resize((OUT_W, OUT_H), Image.LANCZOS), (k * OUT_W, r * OUT_H))
    atlas.save(dst, quality=90, method=6)


if __name__ == '__main__':
    main(*sys.argv[1:3])
