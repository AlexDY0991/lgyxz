"""Paints public/mapNN.webp (travel map, side map, dungeon cards, and what a
large map shows while its pieces arrive) from the ground pictures, in the same
light the game draws them in. The formula is drawn() in src/terrain.js: change
both together. The ground pictures themselves are never touched.

  python tools/mapedit/charts.py          every map
  python tools/mapedit/charts.py 30 08    only these

Needs numpy and pillow. A newly painted large map is cut (cut.mjs), joined
(seams.py) and then charted here.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'public'
AIR = (.78, .045, 1.2)
W = np.array([.299, .587, .114], np.float32)


def soft(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def drawn(a):
    l = np.maximum(.012, a @ W)[..., None]
    c = a * ((AIR[1] + (1 - AIR[1]) * l ** AIR[0]) / l)
    v = (c @ W)[..., None]
    hot = c.max(-1, keepdims=True)
    chroma = hot - c.min(-1, keepdims=True)
    rich = soft(.36, .80, chroma / np.maximum(hot, .05))
    c = v + (c - v) * (AIR[2] - .52 * soft(.26, .7, chroma) - .24 * rich)
    k = np.clip((v - .12) / .5, 0, 1)
    mood = (1 - k) * np.array([.92, .98, 1.16], np.float32) + k * np.array([1.035, 1.01, .94], np.float32)
    return np.clip(c * (1 + (mood - 1) * (1 - .85 * rich)), 0, 1)


def chart(n):
    one, parts = ROOT / f'land{n}.webp', sorted(ROOT.glob(f'land{n}_*_*.webp'))
    if parts:
        whole = Image.new('RGB', (2200, 1467))
        cols = 1 + max(int(p.stem.split('_')[1]) for p in parts); rows = 1 + max(int(p.stem.split('_')[2]) for p in parts)
        xs = [round(i * 2200 / cols) for i in range(cols + 1)]; ys = [round(i * 1467 / rows) for i in range(rows + 1)]
        for p in parts:
            c, r = map(int, p.stem.split('_')[1:])
            whole.paste(Image.open(p).convert('RGB').resize((xs[c + 1] - xs[c], ys[r + 1] - ys[r]), Image.LANCZOS), (xs[c], ys[r]))
    elif one.exists():
        whole = Image.open(one).convert('RGB').resize((940, 627), Image.LANCZOS)
    else:
        return f'{n}: no ground picture, left as it is'
    a = drawn(np.asarray(whole).astype(np.float32) / 255)
    Image.fromarray((a * 255 + .5).astype(np.uint8)).save(ROOT / f'map{n}.webp', 'WEBP', quality=80, method=5)


if __name__ == '__main__':
    todo = sys.argv[1:] or sorted(p.stem[3:] for p in ROOT.glob('map[0-9][0-9].webp'))
    with ProcessPoolExecutor(3) as pool:
        for word in pool.map(chart, todo):
            if word:
                print(word)
    print(len(todo), 'charts')
