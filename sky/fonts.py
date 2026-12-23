"""生成飞行游戏的界面字体，写进 public/sky/。改了界面文字后重跑一次：
   npm i @fontsource/noto-sans @fontsource/noto-sans-sc @fontsource-variable/noto-sans   （任意目录，SIL OFL 授权）
   pip install fonttools brotli
   python3 sky/fonts.py <上面的 node_modules 路径>
正文是 Noto Sans / Noto Sans SC 400、500，只留用到的字。
展示字 ST Display 由 Noto Sans SC 900 收窄、倾斜 12° 得到，西文和数字用 Noto Sans 最粗、最窄的斜体，两者角度一致。
qa/sky.mjs 会检查有没有漏字。"""
import re, sys, math, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
src = pathlib.Path(__file__).parent; FONTS = src.parent / 'public/sky'; nm = pathlib.Path(sys.argv[1])
bare = lambda t: re.sub(r'<!--.*?-->|/\*.*?\*/|(?<![:\'"])//[^\n]*', '', t, flags=re.S)  # 注释里的字不算
text = ''.join(bare((src / f).read_text()) for f in ('game/page.html', 'game/js/main.js', 'game/js/levels.js', 'game/js/world.js', 'pad.html', 'pad.js'))
cjk = ''.join(sorted(set(re.findall(r'[\u2014-\u2026\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]', text))))
latin = ''.join(chr(c) for c in range(0x20, 0x7f)) + '·×−'
def save(f, out, chars, feats=('kern', 'liga', 'tnum', 'palt')):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = list(feats); o.hinting = False; o.name_IDs = [1, 2, 4, 6, 13, 14]
    s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); subset.save_font(f, str(FONTS / out), o)
def slant(f, sx, tan):  # 横向收窄并倾斜，绕基线
    gs = f.getGlyphSet(); new = {}
    for g in f.getGlyphOrder():
        rec = DecomposingRecordingPen(gs); gs[g].draw(rec); pen = TTGlyphPen(None); rec.replay(TransformPen(pen, (sx, 0, tan, 1, 0, 0))); new[g] = pen.glyph()
    for g, gl in new.items():
        f['glyf'][g] = gl; w, _ = f['hmtx'][g]; gl.recalcBounds(f['glyf']); f['hmtx'][g] = (round(w * sx), getattr(gl, 'xMin', 0) if gl.numberOfContours else 0)
def name(f, n):
    for r in list(f['name'].names):
        if r.nameID in (1, 4, 6, 16): f['name'].setName(n.replace(' ', '') if r.nameID == 6 else n, r.nameID, r.platformID, r.platEncID, r.langID)
for w in (400, 500):
    save(TTFont(nm / f'@fontsource/noto-sans/files/noto-sans-latin-{w}-normal.woff2'), f'en-{w}.woff2', latin)
    save(TTFont(nm / f'@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-{w}-normal.woff2'), f'sc-{w}.woff2', cjk)
f = TTFont(nm / '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-900-normal.woff2')
o = subset.Options(); o.layout_features = []; o.hinting = False; s = subset.Subsetter(o); s.populate(text=cjk); s.subset(f); slant(f, .86, math.tan(math.radians(12))); name(f, 'ST Display'); save(f, 'st-sc.woff2', cjk, ())
f = instancer.instantiateVariableFont(TTFont(nm / '@fontsource-variable/noto-sans/files/noto-sans-latin-wdth-italic.woff2'), {'wght': 900, 'wdth': 66}); name(f, 'ST Display'); save(f, 'st-en.woff2', latin)
(FONTS / 'chars.txt').write_text(cjk); print(len(cjk), '字', sum(f.stat().st_size for f in FONTS.glob('*.woff2')) // 1024, 'KB')
