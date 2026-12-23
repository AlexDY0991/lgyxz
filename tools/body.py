#!/usr/bin/env python3
"""把图片转 3D 下载的 GLB 处理成游戏用的角色模型。

  python3 -I tools/body.py 下载的.glb public/models/moli.glb

- 贴图缩到手机够用的大小（颜色 1024，金属/法线 512），转 webp；
- 按「哪些面连在一起」和贴图颜色给每个顶点打部位标签 _PART：
  0 躯干  1 腿和靴子（独立的一块）  2 头发  3 裙摆  4 手臂
  5 整个头和垂在胸前的头发  6 宽袖口、手镯（跟着小臂，不跟着手掌）
  7 肩甲（一整块，介于胸和上臂之间）  8 披风
  游戏里 src/bodies.js 按标签绑骨骼，裙摆不会粘到腿上。
"""
import argparse, io, json, struct
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--color', type=int, default=1024)
ap.add_argument('--detail', type=int, default=512)
ap.add_argument('--hair', type=float, default=.5, help='头发最低到身高的几成')
ap.add_argument('--waist', type=float, default=.655, help='腰线在身高的几成')
ap.add_argument('--dark', type=float, default=95, help='头发颜色的亮度上限；浅色头发要改')
ap.add_argument('--brown', action='store_true', help='头发是棕色、衣服是深蓝等冷色时用：按颜色冷暖认头发')
ap.add_argument('--sleeve', action='store_true', help='宽袖盖住手腕时用：只有肤色的部分算手')
ap.add_argument('--plan', help='按部件指定部位的角色：qiaoqiao、xuaner、longge（见 PLANS）')
ap.add_argument('--shift', type=float, default=0, help='模型没站在正中时，左右挪多少')
ap.add_argument('--silver', type=float, default=0, help='浅肉色的盔甲往银白色调多少（0 到 1），脸部不动')
ap.add_argument('--vivid', type=float, default=1, help='颜色更鲜明：1 不变，1.4 明显；深色盔甲在游戏镜头里发灰时用')
a = ap.parse_args()

# 每个独立部件按它的上下左右前后范围（身高的几成）归类；返回 None 的是身体
# 主体，由下面的通用规则再分手臂、裙摆。'hair' 按前后分成披发和胸前发。
def qiaoqiao(lo, hi):
    if hi[1] < .66 and lo[1] < .5: return 1            # 腿、护膝
    if hi[1] < .7: return 0                             # 胯甲
    if hi[0] > .15 or lo[0] < -.15: return None if hi[1] > .95 else 7
    if hi[1] > .99 or hi[1] < .92 and lo[1] < .8 and hi[2] < 0 or lo[1] > .79 and hi[2] < 0: return 'hair'
    return 5 if lo[1] > .87 else 0
def xuaner(lo, hi):
    if hi[1] < .57 and lo[1] < .2: return 1             # 靴子、内衬裤
    if lo[1] > .53 and hi[1] < .57: return 6            # 手镯
    if lo[1] > .5 and hi[1] < .63: return 3             # 腰间的叶片和珠串
    if lo[1] > .8 or lo[1] > .83: return 5              # 头、发髻、发饰
    if hi[1] < .81 and max(hi[0], -lo[0]) > .09: return 7
    return None if hi[1] - lo[1] > .5 else 0
def longge(lo, hi):
    if hi[1] - lo[1] > .5: return None
    if lo[1] > .88: return 5                            # 眼镜、眼睛
    if lo[1] > .7: return 7
    return 3                                            # 腰前的垂片
PLANS = {f.__name__: f for f in (qiaoqiao, xuaner, longge)}

raw = open(a.src, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
doc = json.loads(raw[20:20 + n]); blob = raw[28 + n:]
KIND = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def view(i):
    v = doc['bufferViews'][i]; o = v.get('byteOffset', 0)
    return blob[o:o + v['byteLength']], v.get('byteStride', 0)

def read(i):
    acc = doc['accessors'][i]; data, stride = view(acc['bufferView'])
    t, w = KIND[acc['componentType']], WIDE[acc['type']]
    size = np.dtype(t).itemsize * w; stride = stride or size; o = acc.get('byteOffset', 0)
    rows = np.frombuffer(data, np.uint8)
    pick = o + np.arange(acc['count'])[:, None] * stride + np.arange(size)
    return rows[pick].copy().view(t).reshape(-1, w)

prims = [p for m in doc['meshes'] for p in m['primitives']]
assert len(doc['meshes']) == 1 and len(prims) == 1, '需要单个网格'
prim = prims[0]
pos, nor, uv = (read(prim['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
pos[:, 0] += a.shift
tri = read(prim['indices']).reshape(-1, 3).astype(np.int64)

mat = doc['materials'][prim['material']]; pbr = mat['pbrMetallicRoughness']
def image(ref):
    if not ref: return None
    im = doc['images'][doc['textures'][ref['index']]['source']]
    return Image.open(io.BytesIO(view(im['bufferView'])[0])).convert('RGB')
color, metal, bump = image(pbr['baseColorTexture']), image(pbr.get('metallicRoughnessTexture')), image(mat.get('normalTexture'))

# 贴图接缝处的重复顶点先并到一起，再找相连的块
_, rep = np.unique(np.round(pos * 1e4).astype(np.int64), axis=0, return_inverse=True)
rep = rep.ravel(); par = np.arange(rep.max() + 1)
def find(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for x, y, z in rep[tri]:
    r = find(x)
    for k in (y, z): par[find(k)] = r
root = np.array([find(i) for i in rep])

tall = pos[:, 1].max()
px = np.asarray(color.resize((1024, 1024)), np.float32)
dye = px[np.clip((uv[:, 1] % 1 * 1024).astype(int), 0, 1023), np.clip((uv[:, 0] % 1 * 1024).astype(int), 0, 1023)]
shade, warm = dye.mean(1), dye[:, 0] - dye[:, 2]
part = np.zeros(len(pos), np.float32)
for r in np.unique(root):
    m = root == r; low, high = pos[m, 1].min() / tall, pos[m, 1].max() / tall
    if low < .02 and high < .75: part[m] = 1
    # 靴子上单独的小饰品
    elif high < .4 and high - low < .06 and np.abs(pos[m, 0]).max() < .16 * tall: part[m] = 1
fixed = np.full(len(pos), -1)
if a.plan:
    part[:] = 0
    for r in np.unique(root):
        m = root == r; to = PLANS[a.plan](pos[m].min(0) / tall, pos[m].max(0) / tall)
        if to == 'hair': fixed[m] = np.where(pos[m, 2] < -.02, 2, 5); part[m] = fixed[m]
        elif to is not None: fixed[m] = part[m] = to
rest = part == 0
if a.plan: rest &= fixed < 0
locks = rest & (shade < a.dark) & (pos[:, 1] > a.hair * tall)
if a.brown: locks &= warm > 12
if a.plan: locks[:] = False
part[locks & (pos[:, 2] < -.02)] = 2
if a.brown: part[locks & (pos[:, 2] >= -.02) & (pos[:, 1] < .9 * tall)] = 5
# 手臂：从指尖沿着网格往上找，找到快要连上身体（腋下）为止
edge = np.concatenate([rep[tri[:, [0, 1]]], rep[tri[:, [1, 2]]], rep[tri[:, [2, 0]]]])
spot = np.zeros((rep.max() + 1, 3)); spot[rep] = pos
def reach(side, cut):
    ok = (spot[:, 1] < cut) & (spot[:, 0] * side > 0)
    e = edge[ok[edge].all(1)]; got = np.zeros(len(spot), bool)
    got[np.argmax(np.where(spot[:, 1] > .3 * tall, spot[:, 0] * side, -9))] = True
    while True:
        more = got.copy(); more[e[got[e[:, 0]], 1]] = True; more[e[got[e[:, 1]], 0]] = True
        if (more == got).all(): return got
        got = more
for side in (-1, 1):
    best = None
    for cut in np.arange(.56, .84, .005) * tall:
        got = reach(side, cut)
        if (np.abs(spot[got, 0]) < .075 * tall).any(): break
        best = got; top = cut
    print('手臂', '左右'[side > 0], '腋下高度 %.3f' % top)
    part[best[rep] & (part == 0) & (fixed < 0)] = 4
skirt = rest & (part == 0) & (pos[:, 1] < a.waist * tall)
if a.plan: skirt &= fixed < 0
part[skirt] = 3
if a.plan == 'longge':
    # 腿和身体是一整块，披风也连在后背上：披风是背后的红布。
    part[skirt] = 1
    red = dye[:, 0] - dye[:, 1:].mean(1); high = pos[:, 1] / tall
    cloth = (red > 24) & (pos[:, 2] < -.06 - .05 * (1 - high / .77)) | (pos[:, 2] < -.105) & (high > .16) | (np.abs(pos[:, 0]) > .185 * tall) & (high < .38)
    part[cloth & (fixed < 0) & (part != 4) & (high > .07) & (high < .82)] = 8
    # 零星认错的点跟着周围走
    for _ in range(3):
        vote = np.zeros((len(spot), 9)); np.add.at(vote, (rep, part.astype(int)), 1)
        near = vote.copy()
        for u, w in ((0, 1), (1, 0)): np.add.at(near, edge[:, u], np.minimum(vote, 1)[edge[:, w]])
        part[(fixed < 0) & (part != 4)] = near.argmax(1)[rep][(fixed < 0) & (part != 4)]
if a.sleeve: part[(part == 4) & ~((warm > 38) & (shade > 90))] = 6

out = bytearray(); views = []; accs = []
def put(data, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
    if target: v['target'] = target
    out.extend(data); views.append(v); return len(views) - 1
def attr(x, kind, target=34962):
    code = next(k for k, t in KIND.items() if t == x.dtype.type)
    acc = {'bufferView': put(x.tobytes(), target), 'componentType': code, 'count': len(x), 'type': kind}
    if kind == 'VEC3': acc.update(min=x.min(0).tolist(), max=x.max(0).tolist())
    accs.append(acc); return len(accs) - 1
images = []
def picture(im, side, quality):
    f = io.BytesIO(); im.resize((side, side), Image.LANCZOS).save(f, 'WEBP', quality=quality, method=6)
    images.append({'mimeType': 'image/webp', 'bufferView': put(f.getvalue())}); return {'index': len(images) - 1}

at = {'POSITION': attr(pos, 'VEC3'), 'NORMAL': attr(nor, 'VEC3'), 'TEXCOORD_0': attr(uv, 'VEC2'), '_PART': attr(part, 'SCALAR')}
ix = attr(tri.astype(np.uint16 if len(pos) < 65536 else np.uint32).ravel(), 'SCALAR', 34963)
if a.silver:
    from PIL import ImageDraw, ImageFilter
    face = Image.new('L', color.size, 0); draw = ImageDraw.Draw(face); w, h = color.size
    for t in tri[(pos[tri][:, :, 1] > .86 * tall).all(1)]: draw.polygon([(u % 1 * w, q % 1 * h) for u, q in uv[t]], 255, 255)
    face = np.asarray(face.filter(ImageFilter.MaxFilter(5)), np.float32)[..., None] / 255
    c = np.asarray(color, np.float32); top = c.max(2, keepdims=True); dull = 1 - c.min(2, keepdims=True) / np.maximum(top, 1)
    # 金边和红布颜色更浓，不受影响
    amount = np.clip((top - 105) / 40, 0, 1) * np.clip((.5 - dull) / .14, 0, 1) * a.silver * (1 - face)
    ivory = np.minimum(255, (c.mean(2, keepdims=True) * 1.06 + 6) * np.array([1.0, .985, 1.0]))
    color = Image.fromarray((c + (ivory - c) * amount).astype(np.uint8))
if a.vivid != 1:
    from PIL import ImageEnhance
    color = ImageEnhance.Contrast(ImageEnhance.Color(color).enhance(a.vivid)).enhance(1 + (a.vivid - 1) * .5)
paint = {'baseColorTexture': picture(color, a.color, 86), 'metallicFactor': 1, 'roughnessFactor': 1}
if metal: paint['metallicRoughnessTexture'] = picture(metal, a.detail, 80)
skin = {'pbrMetallicRoughness': paint, 'doubleSided': True}
if bump: skin['normalTexture'] = picture(bump, a.detail, 88)
new = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
       'meshes': [{'primitives': [{'attributes': at, 'indices': ix, 'material': 0}]}], 'materials': [skin],
       'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': images,
       'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(images))],
       'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'],
       'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
new['buffers'] = [{'byteLength': len(out)}]
text = json.dumps(new, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
with open(a.out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(out)))
    f.write(struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('面', len(tri), '顶点', len(pos), '部位', {k: int((part == i).sum()) for i, k in enumerate(['躯干', '腿', '头发', '裙摆', '手臂', '头前发', '袖口', '肩甲', '披风'])}, '大小 %d KB' % ((28 + len(text) + len(out)) // 1024))
