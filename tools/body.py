#!/usr/bin/env python3
"""把图片转 3D 下载的 GLB 处理成游戏用的角色模型。

  python3 -I tools/body.py 下载的.glb public/models/moli.glb

- 贴图缩到手机够用的大小（颜色 1024，金属/法线 512），转 webp；
- 按「哪些面连在一起」和贴图颜色给每个顶点打部位标签 _PART：
  0 躯干  1 腿和靴子（独立的一块）  2 头发  3 裙摆  4 手臂
  5 垂在胸前的头发  6 宽袖口（跟着小臂，不跟着手掌）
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
a = ap.parse_args()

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
rest = part == 0
locks = rest & (shade < a.dark) & (pos[:, 1] > a.hair * tall)
if a.brown: locks &= warm > 12
part[locks & (pos[:, 2] < -.02)] = 2
if a.brown: part[locks & (pos[:, 2] >= -.02) & (pos[:, 1] < .9 * tall)] = 5
# 手臂：从指尖沿着网格往上找，找到快要连上身体（腋下）为止
edge = np.concatenate([rep[tri[:, [0, 1]]], rep[tri[:, [1, 2]]], rep[tri[:, [2, 0]]]])
spot = np.zeros((rep.max() + 1, 3)); spot[rep] = pos
def reach(side, cut):
    ok = (spot[:, 1] < cut) & (spot[:, 0] * side > 0)
    e = edge[ok[edge].all(1)]; got = np.zeros(len(spot), bool)
    got[np.argmax(spot[:, 0] * side)] = True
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
    part[best[rep] & (part != 1)] = 4
part[rest & (part == 0) & (pos[:, 1] < a.waist * tall)] = 3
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
print('面', len(tri), '顶点', len(pos), '部位', {k: int((part == i).sum()) for i, k in enumerate(['躯干', '腿', '头发', '裙摆', '手臂', '胸前头发', '袖口'])}, '大小 %d KB' % ((28 + len(text) + len(out)) // 1024))
