"""Fits the outlines of what a hero can walk behind (src/covers.js) to the
painting. field.py and frontier.py note them down roughly drawn, in covers.json
beside this file; this finds the edge each one really has and writes
src/maps/covers.json, which only the renderer loads. A few thin things the
search cannot tell from the ground are drawn by hand below.

  python tools/mapedit/field.py && python tools/mapedit/frontier.py
  python tools/mapedit/covers.py [sheet.jpg]    fit all, and draw them

Needs numpy, opencv and pillow.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
BOOK = HERE / 'covers.json'
OUT = HERE.parents[1] / 'src' / 'maps' / 'covers.json'
ART = {'field': 30, 'snow': 52, 'sands': 53}
K = 1.6  # work pixels per map unit

# Map units, x y x y …
HAND = {
    'field': {
        # Road lantern: ring, roof, light, post.
        2: [1488,2245,1494,2244,1498,2249,1496,2255,1500,2257,1501,2261,1505,2266,1502,2270,1503,2285,1502,2289,1502,2316,1494,2316,1494,2290,1484,2285,1486,2270,1482,2266,1485,2261,1490,2259,1490,2255,1487,2250],
        # Notice board, with the beam it hangs from.
        3: [1571,2118,1574,2117,1581,2121,1581,2115,1586,2111,1592,2115,1592,2127,1600,2130,1630,2145,1644,2151,1643,2158,1638,2157,1631,2154,1631,2160,1637,2161,1637,2191,1633,2191,1601,2176,1600,2146,1607,2146,1607,2142,1592,2137,1592,2222,1581,2222,1581,2130,1571,2125],
        # Lantern on the fence rail.
        4: [1828,2100,1834,2100,1835,2108,1843,2115,1840,2119,1840,2129,1841,2132,1833,2137,1824,2132,1826,2129,1826,2120,1823,2118,1829,2110],
        5: [2293,2021,2320,2031,2345,2038,2351,2041,2351,2068,2331,2089,2322,2088,2319,2094,2312,2097,2304,2094,2297,2086,2295,2076,2280,2071,2278,2077,2271,2080,2264,2077,2261,2069,2262,2059,2250,2054,2250,2050,2266,2054,2272,2056,2272,2046,2250,2041,2250,2037,2272,2040,2280,2033],
        7: [1967,1969,1971,1980,1977,1992,1976,2002,1981,2012,1983,2022,1991,2030,1990,2040,1998,2050,2004,2060,2003,2078,2011,2092,2013,2106,2021,2122,2024,2134,2036,2150,2044,2163,2042,2176,2047,2182,2034,2204,2026,2224,2028,2240,2018,2254,1960,2256,1913,2252,1922,2243,1899,2232,1918,2214,1913,2204,1930,2187,1938,2172,1912,2160,1922,2144,1916,2138,1930,2124,1922,2110,1944,2096,1950,2080,1942,2078,1956,2060,1951,2050,1960,2036,1955,2020,1962,2006,1959,1998,1964,1984],
        # Near rope of the footbridge and the posts at its ends.
        8: [1381,967,1381,941,1385,939,1390,942,1390,944,1439,933,1455,928,1472,923,1489,917,1505,911,1515,906,1514,901,1519,898,1525,901,1525,931,1515,931,1515,910,1505,915,1489,921,1472,927,1455,932,1439,937,1390,948,1390,967],
    },
}
# How the search goes about the rest: how far out the edge may lie, how much is
# smoothed over, how fine the line is, and 'glass' for an hourglass, which hides
# with its frame only (whoever stands behind the glass is seen through it).
STONE = dict(grow=5, close=5, open=4, eps=1.1)
TREE = dict(grow=7, close=2.4, open=1.6, eps=1.7)
GLASS = dict(grow=5, close=9, open=2.4, eps=1.4, solid=True, glass=True)
HOW = {
    'field': {0: dict(TREE, cut=[[1080, 2100, 1121, 2134]], tail=[1200, 2280, 1213, 2280, 1207, 2320, 1199, 2320])},
    'snow': {**{i: STONE for i in range(1, 10)}, 11: TREE, 12: dict(TREE, eps=2.2)},
    'sands': {0: dict(STONE, solid=True), **{i: GLASS for i in range(1, 6)}, 6: dict(STONE, solid=True), 7: STONE,
              8: STONE, 9: STONE, 10: TREE, 11: TREE, 12: dict(TREE, eps=1.4), 13: dict(TREE, eps=1.4)},
}


def book():
    return json.loads(BOOK.read_text()) if BOOK.exists() else {}


def note(name, covers):
    """The generators' covers, foot line and rough outline, for the next fit."""
    b = book()
    new = [list(c) for c in covers]
    if b.get(name) != new:
        b[name] = new
        BOOK.write_text(json.dumps(b, separators=(',', ':')).replace('],[', '],\n[') + '\n')
        print(name, 'outlines changed: run tools/mapedit/covers.py')


def picture(art, x0, y0, x1, y1):
    """A piece of a large map from its sixteen tiles, K pixels to the unit."""
    import cv2
    import numpy as np
    from PIL import Image
    k = 8800 / 3600
    a0, b0, a1, b1 = (int(v * k) for v in (x0, y0, x1, y1))
    im = np.zeros((b1 - b0, a1 - a0, 3), np.uint8)
    for c in range(4):
        for r in range(4):
            left, top = c * 2200, r * 1467
            l, t, rr, bb = max(a0, left), max(b0, top), min(a1, left + 2200), min(b1, top + 1467)
            if l >= rr or t >= bb:
                continue
            q = np.array(Image.open(HERE.parents[1] / 'public' / f'land{art}_{c}_{r}.webp').convert('RGB'))
            part = q[t - top:bb - top, l - left:rr - left]
            im[t - b0:t - b0 + part.shape[0], l - a0:l - a0 + part.shape[1]] = part
    return cv2.resize(im, (int((x1 - x0) * K), int((y1 - y0) * K)), interpolation=cv2.INTER_AREA)


def fit(job):
    import cv2
    import numpy as np
    name, i, rough = job
    how, hand = HOW[name].get(i, {}), HAND.get(name, {}).get(i)
    p = np.array(rough, float).reshape(-1, 2)
    every = np.vstack([p, np.array(hand, float).reshape(-1, 2)]) if hand else p
    grow = how.get('grow', 7)
    x0, y0 = np.maximum(0, np.floor(every.min(0) - grow - 16))
    x1, y1 = np.ceil(every.max(0) + grow + 16)
    im = picture(ART[name], x0, y0, x1, y1)
    h, w = im.shape[:2]
    if hand:
        return name, i, list(hand), im, (x0, y0)
    at = lambda q: ((np.array(q, float).reshape(-1, 2) - [x0, y0]) * K).astype(np.int32)
    disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r * K) + 1,) * 2)
    poly = np.zeros((h, w), np.uint8)
    cv2.fillPoly(poly, [cv2.convexHull(at(rough)) if how.get('solid') else at(rough)], 1)
    core = cv2.erode(poly, disc(5))
    if core.sum() < 20:
        core = cv2.erode(poly, disc(1.5))
    m = np.full((h, w), cv2.GC_BGD, np.uint8)
    m[cv2.dilate(poly, disc(grow)) > 0] = cv2.GC_PR_BGD
    m[poly > 0] = cv2.GC_PR_FGD
    m[core > 0] = cv2.GC_FGD
    cv2.setRNGSeed(1)
    cv2.grabCut(cv2.cvtColor(cv2.bilateralFilter(im, 7, 30, 5), cv2.COLOR_RGB2LAB), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    f = ((m == 1) | (m == 3)).astype(np.uint8)
    f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, disc(how.get('close', 1.6)))
    f = cv2.morphologyEx(f, cv2.MORPH_OPEN, disc(how.get('open', 1.1)))
    for a, b, c, d in how.get('cut', []):
        (l, t), (r, u) = at([a, b, c, d])
        f[max(0, t):u, max(0, l):r] = 0
    if how.get('tail'):
        cv2.fillPoly(f, [at(how['tail'])], 1)
    n, parts, _, _ = cv2.connectedComponentsWithStats(f)
    f = (parts == max(range(1, n), key=lambda j: ((parts == j) & (poly > 0)).sum())).astype(np.uint8)
    line = lambda f: max(cv2.findContours(f, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    thin = lambda c: cv2.approxPolyDP(c, how.get('eps', 1.2) * K, True).reshape(-1, 2)
    out = thin(line(f))
    if how.get('glass'):
        ys, xs = np.nonzero(f)
        mid = np.array([xs.mean(), ys.mean()])
        q = np.stack([xs, ys], 1) - mid
        axis = np.linalg.eigh(q.T @ q)[1][:, -1]
        axis = axis * np.sign(axis[1])  # downwards
        run = q @ axis
        low, high = run.min(), run.max()
        yy, xx = np.mgrid[:h, :w]
        t = ((xx - mid[0]) * axis[0] + (yy - mid[1]) * axis[1] - low) / (high - low)
        hole = cv2.erode(f, disc(6)) * ((t > .3) & (t < .84)).astype(np.uint8)
        inner = thin(line(hole))[::-1]
        a, b = min(((a, b) for a in range(len(out)) for b in range(len(inner))), key=lambda s: ((out[s[0]] - inner[s[1]]) ** 2).sum())
        out = np.vstack([out[:a + 1], inner[b:], inner[:b + 1], out[a:]])
    return name, i, (out / K + [x0, y0]).round().astype(int).ravel().tolist(), im, (x0, y0)


def main():
    from PIL import Image, ImageDraw
    b = book()
    jobs = [(name, i, c[4:]) for name in b for i, c in enumerate(b[name])]
    out = {ART[name]: [] for name in b}
    with ProcessPoolExecutor(4) as pool:
        done = list(pool.map(fit, jobs))
    sheet = Image.new('RGB', (9 * 226, 300 * ((len(done) + 8) // 9)), (30, 30, 30))
    for n, (name, i, line, im, (x0, y0)) in enumerate(done):
        out[ART[name]].append(b[name][i][:4] + line)
        v = Image.fromarray(im)
        q = [((line[j] - x0) * K, (line[j + 1] - y0) * K) for j in range(0, len(line), 2)]
        s = min(222 / v.width, 280 / v.height)
        v = Image.eval(v.resize((int(v.width * s), int(v.height * s))), lambda c: min(255, int(c * 1.25) + 10))
        d = ImageDraw.Draw(v)
        q = [(x * s, y * s) for x, y in q]
        d.line(q + q[:1], fill=(60, 255, 120), width=1)
        sheet.paste(v, (226 * (n % 9), 300 * (n // 9) + 16))
        ImageDraw.Draw(sheet).text((226 * (n % 9) + 2, 300 * (n // 9) + 2), f'{name} {i}: {len(line) // 2} points', fill=(255, 255, 255))
    OUT.write_text(json.dumps(out, separators=(',', ':')))
    print('fitted', len(done), 'outlines,', sum(len(c) // 2 - 2 for v in out.values() for c in v), 'points')
    if len(sys.argv) > 1:
        sheet.save(sys.argv[1], quality=90)


if __name__ == '__main__':
    main()
