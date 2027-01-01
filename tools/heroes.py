#!/usr/bin/env python3
"""把八位首发英雄和七位首领的新模型分好部位，写成游戏用的 GLB。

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

# 七位首领（建模图在 art/refs/hunyuan）。hem 裙摆底边 pit 腋下 plate 肩上那一层的（最低处，离中线多远） head 头和帽子的半宽 gap 袖子和身子贴着的，两者的分界（腋下处，y=.5 处离中线多远）
KINGS = {
 'keeper':   dict(sh=(.12,.82), el=(.2,.71), wr=(.285,.605), fi=(.32,.525), neck=.9, waist=.69, hip=(.09,.55), hem=.13, leg=.056, top=.3, pit=.745, plate=(.775,.1), head=.12),
 'curator':  dict(sh=(.11,.845), el=(.19,.72), wr=(.275,.6), fi=(.335,.51), neck=.9, waist=.69, hip=(.07,.57), hem=.1, leg=.045, top=.3, pit=.74, plate=(.745,.1), head=.12),
 'delver':   dict(sh=(.15,.87), el=(.25,.715), wr=(.315,.6), fi=(.355,.51), neck=.93, waist=.63, hip=(.09,.5), hem=.34, leg=.09, top=.5, pit=.75, plate=(9,0), head=.15, gap=(.17,.24)),
 'listener': dict(sh=(.14,.87), el=(.22,.74), wr=(.3,.63), fi=(.36,.53), neck=.965, waist=.68, hip=(.085,.54), hem=.095, leg=.055, top=.12, pit=.75, plate=(.81,.12), head=.2, gap=(.145,.2)),
 'headless': dict(sh=(.155,.92), el=(.24,.77), wr=(.31,.66), fi=(.355,.55), neck=1.05, waist=.74, hip=(.1,.58), hem=.1, leg=.06, top=.3, pit=.82, plate=(.9,.14), head=.09),
 'taxer':    dict(sh=(.17,.83), el=(.25,.7), wr=(.315,.62), fi=(.355,.52), neck=.93, waist=.56, hip=(.11,.5), hem=.06, leg=.055, top=.07, pit=.68, plate=(.78,.13), head=.1, gap=(.185,.245)),
 'soaked':   dict(sh=(.15,.92), el=(.24,.79), wr=(.325,.645), fi=(.375,.505), neck=.985, waist=.7, hip=(.085,.56), hem=.48, leg=.13, top=.5, pit=.815, plate=(9,0), head=.12, gap=(.155,.21)),
 'tally':    dict(sh=(.135,.745), el=(.21,.615), wr=(.275,.5), fi=(.315,.375), neck=.735, waist=.5, hip=(.085,.42), hem=.24, leg=.09, top=.3, pit=.62, plate=(9,0), head=.11, gap=(.14,.2)),
 'suit':     dict(sh=(.13,.9), el=(.21,.76), wr=(.295,.6), fi=(.36,.46), neck=.965, waist=.64, hip=(.085,.48), hem=.29, leg=.1, top=.45, pit=.78, plate=(9,0), head=.16, gap=(.15,.2)),
 'lamplighter': dict(sh=(.13,.885), el=(.225,.73), wr=(.285,.6), fi=(.35,.45), neck=.945, waist=.68, hip=(.08,.54), hem=.25, leg=.075, top=.33, pit=.78, plate=(9,0), head=.11, gap=(.14,.215)),
 'ballast':  dict(sh=(.165,.8), el=(.235,.665), wr=(.29,.54), fi=(.33,.41), neck=.885, waist=.61, hip=(.1,.5), hem=-1, leg=0, top=-1, pit=.69, plate=(9,0), head=.1, gap=(.15,.2)),
 # 七座洞穴自己的人（2026 年第二批）。pack=背上的东西单独一根骨头，低于这个 z、高于这个 y 的都算
 'carver':    dict(sh=(.12,.885), el=(.205,.77), wr=(.3,.625), fi=(.365,.475), neck=.94, waist=.675, hip=(.1,.5), hem=.235, leg=.07, top=.33, pit=.77, plate=(9,0), head=.1, gap=(.13,.2), pack=(.62,-.085)),
 'icecutter': dict(sh=(.13,.87), el=(.22,.715), wr=(.3,.61), fi=(.338,.488), neck=.92, waist=.64, hip=(.1,.5), hem=.305, leg=.09, top=.4, pit=.75, plate=(.77,.14), head=.1, gap=(.175,.2)),
 'prior':     dict(sh=(.125,.89), el=(.21,.745), wr=(.3,.615), fi=(.335,.485), neck=.925, waist=.68, hip=(.085,.54), hem=.1, leg=.05, top=.2, pit=.79, plate=(9,0), head=.11, gap=(.12,.2)),
 'scholar':   dict(sh=(.135,.88), el=(.215,.74), wr=(.305,.615), fi=(.355,.48), neck=.955, waist=.645, hip=(.09,.54), hem=.08, leg=.05, top=.2, pit=.785, plate=(9,0), head=.1, gap=(.13,.21)),
 'nightwatch':dict(sh=(.13,.88), el=(.215,.745), wr=(.285,.625), fi=(.345,.47), neck=.955, waist=.655, hip=(.09,.5), hem=.25, leg=.07, top=.36, pit=.775, plate=(9,0), head=.1, gap=(.125,.2)),
 'mender':    dict(sh=(.125,.79), el=(.22,.66), wr=(.295,.52), fi=(.338,.41), neck=.83, waist=.585, hip=(.1,.46), hem=.285, leg=.085, top=.36, pit=.69, plate=(9,0), head=.12, gap=(.125,.2)),
 'hourman':   dict(sh=(.13,.895), el=(.2,.735), wr=(.28,.59), fi=(.313,.47), neck=.97, waist=.69, hip=(.085,.54), hem=.31, leg=.07, top=.42, pit=.82, plate=(9,0), head=.1, gap=(.117,.2)),
 'puppet':    dict(sh=(.125,.82), el=(.212,.675), wr=(.3,.56), fi=(.354,.44), neck=.885, waist=.61, hip=(.095,.42), hem=.34, leg=.06, top=.4, pit=.765, plate=(9,0), head=.1, gap=(.11,.17)),
 'drownling': dict(sh=(.125,.91), el=(.2,.787), wr=(.284,.64), fi=(.357,.51), neck=.965, waist=.7, hip=(.085,.55), hem=.15, leg=.055, top=.3, pit=.8, plate=(9,0), head=.1, gap=(.118,.19)),
 'pourer':   dict(sh=(.11,.845), el=(.195,.72), wr=(.265,.63), fi=(.33,.545), neck=.93, waist=.72, hip=(.07,.57), hem=.045, leg=.05, top=.05, pit=.76, plate=(.82,.08), head=.145),
}

# 不是人形的：不分部位，骨头和权重在 src/creatures.js
WILD = ['beetle','hermit','otter','copyhand','scorpion','camel','golden','ropesnake','ashmoth','blindfish','lampfish','underice','candle','waterjar','sandcat','snowman']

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

def unlined(V, I, low, high):
    """长袍里看不见的腿和衬里去掉：不然迈步时会从袍子里戳出来。返回留下的三角面。"""
    T = V[I]; c = T.mean(1); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    band = (T[:, :, 1].max(1) > low) & (T[:, :, 1].min(1) < high) & (np.abs(c[:, 0]) < .2); B = T[band]
    e1, e2 = B[:, 1] - B[:, 0], B[:, 2] - B[:, 0]; gone = np.zeros(len(I), bool)
    for t in np.where((T[:, :, 1].min(1) > low) & (T[:, :, 1].max(1) < high) & (np.abs(c[:, 0]) < .2))[0]:
        hits = 0
        # 几个朝外的方向全被挡住，才算看不见
        for k in ((0, 0), (.5, 0), (-.5, 0), (0, .5), (0, -.5)):
            d = n[t] + np.array([k[0] * n[t][2], k[1], -k[0] * n[t][0]]); d /= np.linalg.norm(d); o = c[t] + n[t] * .0015
            p = np.cross(d, e2); det = (e1 * p).sum(1); ok = np.abs(det) > 1e-12; inv = np.where(ok, 1 / np.where(ok, det, 1), 0); s = o - B[:, 0]
            u = (s * p).sum(1) * inv; qv = np.cross(s, e1); v = (qv @ d) * inv; far = (e2 * qv).sum(1) * inv
            hits += bool((ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (far > 0) & (far < .4)).any())
        gone[t] = hits == 5
    return I[~gone]

def reign(name, V, I):
    """首领的部位。手臂只在腋下以上和身子相连，所以从指尖往上漫到腋下就是整条袖子。"""
    j = KINGS[name]; x, y, z = V.T; u = np.abs(x)
    _, rep = np.unique(np.round(V * 1e4).astype(np.int64), axis=0, return_inverse=True); rep = rep.ravel(); m = rep.max() + 1
    edge = np.concatenate([rep[I[:, [0, 1]]], rep[I[:, [1, 2]]], rep[I[:, [2, 0]]]])
    def flood(seed, ok):
        got = np.zeros(m, bool); got[rep[seed]] = True; fine = np.zeros(m, bool); fine[rep[ok]] = True; got &= fine; e = edge[fine[edge].all(1)]
        while True:
            more = got.copy(); more[e[got[e[:, 0]], 1]] = True; more[e[got[e[:, 1]], 0]] = True
            if (more == got).all(): return got[rep]
            got = more
    part = np.zeros(len(V), int); part[y < j['waist']] = 3
    P2 = np.c_[u, y]; up, _ = seg(P2, j['sh'], j['el']); low, _ = seg(P2, j['el'], j['wr'])
    d = np.array(j['fi']) - np.array(j['wr']); far = np.linalg.norm(d); d /= far; q = P2 - j['wr']; along = q @ d; off = np.abs(q @ np.array([-d[1], d[0]]))
    arm = np.zeros(len(V), bool); g0, g1 = j.get('gap', (.07, .07)); gap = g0 + (g1 - g0) * np.clip((j['pit'] - y) / (j['pit'] - .5), 0, 1.4)
    for s in (-1, 1):
        side = (x * s > gap) & (z > -.13)
        # 腋下以上：离上臂骨头近的也算手臂，肩膀才弯得顺
        arm |= flood(side & (along > far * .6) & (off < .05), side & ((y < j['pit']) | ((up < .06) & (u > j['sh'][0]) & (y < j['sh'][1]))))
    arm |= (u > j['sh'][0] + .08) & (y > j['waist'] + .06)
    if name == 'tally': arm |= (u > .17 + (.55 - y) * .2) & (y > .41) & (y < .6) & (z > -.1)      # 垂到腰下的袖角
    # 袖子里的碎布片不和袖子连着：整片都在袖子那一侧、挨着手臂的，跟着手臂走
    lone = rep.copy()
    root = np.arange(m)
    while True:
        low2 = root.copy(); np.minimum.at(low2, edge[:, 0], root[edge[:, 1]]); np.minimum.at(low2, edge[:, 1], root[edge[:, 0]])
        if (low2 == root).all(): break
        root = low2[low2]
    lone = root[rep]
    for c in np.unique(lone):
        bit = lone == c
        if bit.sum() < 400 and (y[bit] < j['sh'][1]).all() and (u[bit] > gap[bit]).mean() > .8 and y[bit].min() > j['hip'][1] - .12 and np.minimum(up, low)[bit].min() < .09: arm |= bit
    part[arm] = 6; part[arm & (along > -.01) & (off < .055)] = 4; part[arm & (np.minimum(up, low) < .045) & (along < 0)] = 4
    if name in ('soaked', 'ballast'): part[arm] = 4      # 短袖、光膀子，没有垂下来的大袖
    foot = y < j['hem']; part[foot & ~arm] = 1
    for s in (-1, 1) if foot.any() else ():
        ring = (y > j['hem'] - .04) & foot & (x * s > .02); cx, cz = np.median(x[ring]) * s, np.median(z[ring])
        k = np.clip((y - j['hem']) / (j['hip'][1] - j['hem']), 0, 1); mid = cx + (j['hip'][0] - cx) * k
        part[flood(foot & (x * s > .02), (x * s > .004) & (foot | ((np.hypot(x * s - mid, z - cz) < j['leg']) & (y < j['top'])))) & ~arm] = 1
    lo, wide = j['plate']; part[(y > lo) & (u > wide) & (y < j['neck'] + .04) & (part != 4)] = 7
    part[(y > j['neck'] + .005) & (u < np.where(y > j['neck'] + .075, j['head'], min(j['head'], .085)))] = 5
    if name == 'listener': part[y > 1.0] = 5
    if name == 'tally': part[(y > .5) & (z < -.075 - .115 * (y - .53))] = 7      # 背后的木箱，自己一根骨头
    if 'pack' in j: part[(y > j['pack'][0]) & (z < j['pack'][1])] = 7
    if name == 'mender':       # 背上的沙斗，斗口伸到头顶上；斗笠是单独一块
        box = ((z < -.085) & (y > .63)) | ((y > .84) & ((z < (y - .85) * .7 - .03) | (y > 1) | (u > .13)))
        for c in np.unique(lone):
            bit = lone == c
            if z[bit].max() > .2 and y[bit].min() > .85: box[bit] = False
            elif bit.sum() < 400 and y[bit].min() > .85: box[bit] = True
        part[box] = 7
    if name == 'hourman':      # 铜人是一节一节的：整节归手臂
        for c in np.unique(lone):
            if u[lone == c].min() > .09 and y[lone == c].min() > .4: part[lone == c] = 4
    if name == 'pourer': part[(y > .95) | ((y > .9) & (u < .07))] = 5
    return part

kinds = ['躯干', '腿', '后发', '裙摆', '手臂', '头前发', '袖口', '肩甲', '披风']
for name in a.who or [*J, *KINGS, *WILD]:
    q = dict(np.load(f'{a.dir}/{name}.npz'))
    if name == 'pourer': q['i'] = unlined(q['v'], q['i'].astype(int), .06, .6).astype(q['i'].dtype)
    part = np.zeros(len(q['v'])) if name in WILD else reign(name, q['v'], q['i']) if name in KINGS else cut(name, q['v'], q['i'], q['uv'], q['img']); q['part'] = part.astype(np.float32)
    if name == 'tally': box = (part == 7)[q['i']]; c = q['v'][q['i']].mean(1); q['i'] = q['i'][box.all(1) | (~box.any(1) & ~((c[:, 1] > .74) & (c[:, 2] < -.05)))]      # 箱子要举起来，和后背粘着的面、翘在肩后的绳头去掉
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
    with open(f'{a.out}/{J[name]["file"] if name in J else name}.glb', 'wb') as w:
        w.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(out)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(name, len(q['i']), '面', len(q['v']), '点', (28 + len(text) + len(out)) // 1024, 'KB', note)
