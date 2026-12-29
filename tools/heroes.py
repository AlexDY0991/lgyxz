#!/usr/bin/env python3
"""把八位首发英雄的新模型分好部位，写成游戏用的 GLB。

  python3 -I tools/heroes.py 目录 [英雄…]      目录里放 drake.npz 等（减面、重烘贴图之后的）
  python3 -I tools/heroes.py 目录 --out public/models

新模型从头到脚是连成一整块的，没有独立部件可以认，所以按三样东西分：离骨头多远、
沿着表面能不能走到、贴图是什么颜色。部位编号和 tools/body.py 一样：
  0 躯干 1 腿 2 后面的头发 3 裙摆 4 手臂 5 头和胸前的头发 6 袖口 7 肩甲 8 披风
关节数字和 src/bodies.js 的 rigs 是同一份，改一处要改两处。
"""
import argparse, io, json, struct
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('dir'); ap.add_argument('who', nargs='*'); ap.add_argument('--out'); ap.add_argument('--side', type=int, default=1280)
a = ap.parse_args()

# sh 肩 el 肘 wr 腕 fi 指尖 hip 胯 leg 腿粗（脚踝、膝、胯） hair 头发最低处和左右范围
J = {
 'drake':    dict(file='drake', sh=(.13,.885), el=(.205,.745), wr=(.29,.595), fi=(.325,.498), neck=.945, waist=.69, hip=(.095,.55), leg=(.05,.065,.062), hair=(.85,.1), pit=.8),
 'lark':     dict(file='lark', sh=(.125,.91), el=(.205,.79), wr=(.285,.66), fi=(.35,.565), neck=.975, waist=.735, hip=(.08,.57), leg=(.05,.09,.1), hair=(.875,.13), pit=.82),
 'winter':   dict(file='winter', sh=(.11,.905), el=(.195,.775), wr=(.275,.645), fi=(.335,.56), neck=.965, waist=.75, hip=(.08,.6), leg=(.045,.055,.075), hair=(.79,.14), pit=.8),
 'dawn':     dict(file='dawn', sh=(.1,.92), el=(.185,.775), wr=(.255,.655), fi=(.295,.565), neck=.985, waist=.775, hip=(.07,.61), leg=(.045,.05,.07), hair=(.6,.13), pit=.8),
 'melody':   dict(file='melody', sh=(.095,.9), el=(.175,.775), wr=(.25,.67), fi=(.318,.588), neck=.95, waist=.72, hip=(.065,.6), leg=(.045,.06,.075), hair=(.95,.1), pit=.8),
 'camellia': dict(file='camellia', sh=(.11,.92), el=(.185,.775), wr=(.25,.64), fi=(.297,.545), neck=.965, waist=.745, hip=(.08,.59), leg=(.045,.055,.075), hair=(.7,.13), pit=.8),
 'blaze':    dict(file='blaze', sh=(.11,.88), el=(.18,.725), wr=(.25,.575), fi=(.28,.49), neck=.93, waist=.67, hip=(.08,.55), leg=(.045,.05,.075), hair=(.93,.11), pit=.77),
 'luna':     dict(file='luna', sh=(.1,.85), el=(.195,.745), wr=(.285,.645), fi=(.35,.568), neck=.925, waist=.7, hip=(.075,.5), leg=(.055,.085,.085), hair=(.76,.14), pit=.79),
}

def seg(P, A, B):
    """每个点到线段 AB 的距离（只看左右和上下）和走到了几成。"""
    A, B = np.array(A), np.array(B); d = B - A; t = np.clip((P - A) @ d / (d @ d), 0, 1)
    return np.linalg.norm(P - A - t[:, None] * d, axis=1), t

def cut(name, V, I, U, img):
    j = J[name]; x, y, z = V.T; u = np.abs(x); tall = y.max()
    _, rep = np.unique(np.round(V * 1e4).astype(np.int64), axis=0, return_inverse=True); rep = rep.ravel(); m = rep.max() + 1
    edge = np.concatenate([rep[I[:, [0, 1]]], rep[I[:, [1, 2]]], rep[I[:, [2, 0]]]])
    h, w = img.shape[:2]; dye = img[np.clip((U[:, 1] * h).astype(int), 0, h - 1), np.clip((U[:, 0] * w).astype(int), 0, w - 1)].astype(np.float32)
    # 颜色先和邻居平均一下，免得一根金线就换了部位
    tone = np.zeros((m, 3)); num = np.zeros(m); np.add.at(tone, rep, dye); np.add.at(num, rep, 1); tone /= num[:, None]
    for _ in range(2):
        s, k = tone.copy(), np.ones(m)
        for p, q in ((0, 1), (1, 0)): np.add.at(s, edge[:, p], tone[edge[:, q]]); np.add.at(k, edge[:, p], 1)
        tone = s / k[:, None]
    tone = tone[rep]; r, g, b = tone.T; shade = tone.mean(1); spot = np.zeros((m, 3)); spot[rep] = V
    def flood(seed, ok):
        got = np.zeros(m, bool); got[rep[seed]] = True; fine = np.zeros(m, bool); fine[rep[ok]] = True; got &= fine; e = edge[fine[edge].all(1)]
        while True:
            more = got.copy(); more[e[got[e[:, 0]], 1]] = True; more[e[got[e[:, 1]], 0]] = True
            if (more == got).all(): return got[rep]
            got = more
    part = np.zeros(len(V), int); part[y < j['waist']] = 3
    crown = np.median(tone[y > tall - .05], 0); like = np.linalg.norm(tone - crown, axis=1); lock = (like < 46) & (y > j['hair'][0]) & (u < j['hair'][1])
    # 手臂：离手臂的骨头够近，而且从指尖能一路走过来
    P2 = np.c_[u, y]; up, t1 = seg(P2, j['sh'], j['el']); low, t2 = seg(P2, j['el'], j['wr']); han, t3 = seg(P2, j['wr'], j['fi'])
    wide = {'lark': .085, 'luna': .075}.get(name, .062); near = np.minimum(np.minimum(up, low), han)
    arm = np.zeros(len(V), bool)
    for s in (-1, 1):
        side = x * s > .07; tip = side & (u > j['fi'][0] - .03) & (np.abs(y - j['fi'][1]) < .05) & (near < .05)
        arm |= flood(tip, side & (near < wide) & (y < j['pit']) & ~lock)
    part[arm] = 4
    # 腿：先量出靴子站在哪儿，再顺着往胯上走，不离开腿的粗细，也不穿进裙子的颜色
    A, B, C = j['leg']; cloth = {'lark': shade < 120, 'dawn': b > r + 14, 'melody': r > b - 4, 'camellia': r > g + 78, 'blaze': (b > r + 14) | (r > g + 34), 'winter': b > r + 34}.get(name, np.zeros(len(V), bool)) & (y > (.27 if name == 'lark' else .2 if name == 'melody' else .13))
    for s in (-1, 1):
        boot = (y > .09) & (y < .13) & (x * s > .04) & (x * s < .2) & (np.abs(z) < .07); cx, cz = np.median(x[boot]) * s, np.median(z[boot])
        k = np.clip((y - .11) / (j['hip'][1] - .11), 0, 1); mid = cx + (j['hip'][0] - cx) * k; size = A + (B - A) * np.clip(k * 2.4, 0, 1) + (C - B) * np.clip(k * 2 - 1, 0, 1)
        off = np.hypot(x * s - mid, z - cz); foot = (y < .1) & (np.abs(x * s - cx) < .075)
        part[flood(foot & (y < .08), foot | (off < size) & (x * s > .004) & (y < j['hip'][1] - .02) & ~cloth) & ~arm] = 1
    # 头发：颜色像头顶
    lo, side = j['hair']
    if name == 'melody': like = np.where(y > j['neck'], 0, 999)
    hair = (like < 52) & (y > lo) & (u < side) & ~arm
    if name in ('drake', 'blaze'): hair &= (z < -.01) | (y > j['neck'])
    part[hair] = np.where(z[hair] < -.02, 2, 5)
    part[(y > j['neck'] + .005) & (part != 2) & (u < .12)] = 5
    # 肩甲、披肩：架在胸和上臂之间
    yy = {'drake': .79, 'lark': .83, 'winter': 9, 'dawn': .85, 'melody': .82, 'camellia': .825, 'blaze': .775, 'luna': 9}[name]
    plate = (y > yy) & (u > .1) & (y < j['neck'] + .02) & ~hair
    if name in ('winter', 'luna'): plate[:] = False      # 小披肩整件跟着胳膊抬
    if name == 'lark': plate &= (x < 0) & (up > .02) & (r > 110) & (g > 80)
    if name == 'dawn': plate = (y > yy) & (x > .055) & (r > b + 45) & (y < j['neck']) & ~hair
    part[plate & (part != 5) & (part != 2)] = 7
    # 披风：背后的那块布
    if name == 'drake': cape = (r > g + 28) & (r > b + 28) & (z < -.035) & (y < .9) & (y > .13) & ((u < .1) | (y < .72)); cape |= (z < -.1) & (y < .8) & (part != 2)
    elif name == 'blaze': cape = (r > g + 40) & (r > b + 40) & (z < -.05) & (y < .88) & (y > .5) & (z < -.05 - .12 * (.86 - y))
    elif name == 'luna': cape = (g > b - 14) & (z < -.05) & (y < .8) & (y > .1)
    else: cape = np.zeros(len(V), bool)
    part[cape & ~arm] = 8
    # 少数服从多数，零星认错的点跟着周围走
    for _ in range(5):
        vote = np.zeros((m, 9)); np.add.at(vote, (rep, part), 1); vote = (vote == vote.max(1, keepdims=True)) * 1.; vote /= vote.sum(1, keepdims=True); s = vote * 1.01
        for p, q in ((0, 1), (1, 0)): np.add.at(s, edge[:, p], vote[edge[:, q]])
        part = s.argmax(1)[rep]
    # 袖口跟着小臂，不跟着手掌
    d = np.array(j['fi']) - np.array(j['wr']); far = np.linalg.norm(d); along = (P2 - j['wr']) @ d / far; skin = (r > b + 28) & (shade > 95) & (r > 120)
    part[(part == 4) & ~skin & (along < far * .5) & (along > -.09)] = 6
    return part

kinds = ['躯干', '腿', '后发', '裙摆', '手臂', '头前发', '袖口', '肩甲', '披风']
for name in a.who or J:
    q = dict(np.load(f'{a.dir}/{name}.npz')); part = cut(name, q['v'], q['i'], q['uv'], q['img']); q['part'] = part.astype(np.float32)
    np.savez(f'{a.dir}/{name}.npz', **q); note = {k: int((part == i).sum()) for i, k in enumerate(kinds) if (part == i).any()}
    if not a.out: print(name, len(q['i']), '面', note); continue
    out = bytearray(); views = []; accs = []
    def put(data, target=None):
        while len(out) % 4: out.append(0)
        v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
        if target: v['target'] = target
        out.extend(data); views.append(v); return len(views) - 1
    def attr(x, kind, code, target=34962, unit=False):
        acc = {'bufferView': put(x.tobytes(), target), 'componentType': code, 'count': len(x), 'type': kind}
        if unit: acc['normalized'] = True
        if kind == 'VEC3' and code == 5126: acc.update(min=x.min(0).tolist(), max=x.max(0).tolist())
        accs.append(acc); return len(accs) - 1
    n = q['n'] / np.maximum(np.linalg.norm(q['n'], axis=1, keepdims=True), 1e-9)
    # 法线和部位合占四个字节，贴图坐标用短整数：一个角色省下两百多 KB。src/bodies.js 读进来再还原
    mix = np.zeros((len(n), 4), np.int8); mix[:, :3] = np.round(n * 127); mix[:, 3] = q['part']; at = {'POSITION': attr(q['v'].astype(np.float32), 'VEC3', 5126)}
    slot = put(mix.tobytes(), 34962); views[slot]['byteStride'] = 4
    for key, o, code, kind, unit in (('NORMAL', 0, 5120, 'VEC3', True), ('_PART', 3, 5121, 'SCALAR', False)):
        accs.append({'bufferView': slot, 'byteOffset': o, 'componentType': code, 'count': len(n), 'type': kind, **({'normalized': True} if unit else {})}); at[key] = len(accs) - 1
    at['TEXCOORD_0'] = attr(np.round(np.clip(q['uv'], 0, 1) * 65535).astype(np.uint16), 'VEC2', 5123, unit=True)
    ix = attr(q['i'].astype(np.uint16).ravel(), 'SCALAR', 5123, 34963); assert len(q['v']) < 65536
    f = io.BytesIO(); Image.fromarray(q['img']).resize((a.side, a.side), Image.LANCZOS).save(f, 'WEBP', quality=84, method=6)
    images = [{'mimeType': 'image/webp', 'bufferView': put(f.getvalue())}]
    while len(out) % 4: out.append(0)
    new = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': at, 'indices': ix, 'material': 0}]}],
           'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .8}, 'doubleSided': True}],
           'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': images, 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}],
           'extensionsUsed': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'extensionsRequired': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
    text = json.dumps(new, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    with open(f'{a.out}/{J[name]["file"]}.glb', 'wb') as w:
        w.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(out)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(name, len(q['i']), '面', len(q['v']), '点', (28 + len(text) + len(out)) // 1024, 'KB', note)
