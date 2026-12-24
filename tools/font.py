"""Rebuild public/fonts/serif.woff2 with every Chinese character the game
draws, and list them in serif.txt (read by qa/arsenal.mjs).

  npm pack @fontsource/noto-serif-sc@5.3.2 && tar xzf fontsource-*.tgz
  pip install fonttools brotli
  python tools/font.py package/files
"""
import glob, re, sys, tempfile, os
from fontTools import merge, subset
from fontTools.ttLib import TTFont
files = sys.argv[1]
out = 'public/fonts/serif.woff2'
old = {c for c in TTFont(out).getBestCmap()}
# The word filter is never shown, so its letters stay out of the font.
text = ''.join(open(p, encoding='utf8').read() for p in
    sorted(set(glob.glob('src/**/*.js', recursive=True)) - {'src/words.js'}) + glob.glob('src/**/*.json', recursive=True) + ['public/news.json', 'index.html', 'server.mjs'])
want = old | {ord(c) for c in text if 0x2e80 < ord(c) < 0xffff}
print('new:', ''.join(sorted(chr(c) for c in want - old)))
tmp = tempfile.mkdtemp()
parts = []
got = set()
for p in sorted(glob.glob(files + '/noto-serif-sc-*-600-normal.woff2')):
    if re.search(r'-(latin|latin-ext|cyrillic|vietnamese|chinese-simplified)-600', p): continue
    f = TTFont(p); keep = (set(f.getBestCmap()) & want) - old - got
    if not keep: continue
    s = subset.Subsetter(subset.Options(layout_features=[], notdef_outline=True)); s.populate(unicodes=keep); s.subset(f)
    f.flavor = None; q = os.path.join(tmp, str(len(parts)) + '.ttf'); f.save(q); parts.append(q); got |= keep
if parts:
    base = TTFont(out); base.flavor = None
    for t in ('GSUB', 'GPOS', 'BASE', 'STAT', 'vhea', 'vmtx'):
        if t in base: del base[t]
    b = os.path.join(tmp, 'base.ttf'); base.save(b)
    for q in parts:
        f = TTFont(q)
        for t in ('GSUB', 'GPOS', 'GDEF', 'BASE', 'STAT', 'vhea', 'vmtx', 'VORG'):
            if t in f: del f[t]
        f.save(q)
    m = merge.Merger().merge([b] + parts); m.flavor = 'woff2'; m.save(out)
have = set(TTFont(out).getBestCmap())
open('public/fonts/serif.txt', 'w', encoding='utf8').write(''.join(chr(c) for c in sorted(have) if c > 0x2e80))
print('characters:', len(have), 'bytes:', os.path.getsize(out), 'missing:', ''.join(chr(c) for c in sorted(want - have)))
