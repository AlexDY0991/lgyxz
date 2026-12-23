"""Where snow settles on the harbour plate (land08), for the winter dress in
src/yuletide.js. Red: deep snow (roofs, wall tops, rocks). Green: a trodden
dusting on the streets. Blue: the brightness around each pixel, so the snow
keeps the plate's own tiles and joints as relief.
python tools/art/snow08.py  ->  public/snow08.webp"""
import json, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, K = 900, 600, 2
ROOFS = [
 (1, [0,140,28,134,79,191,24,201,0,188]), (.9, [0,192,39,224,0,234]),
 (1, [122,208,146,228,122,279,100,259]), (1, [147,226,190,256,186,259,146,232]),
 (1, [3,276,50,297,78,318,104,351,24,316]), (.95, [0,284,21,316,2,350,0,350]),
 (1, [214,103,253,121,232,167,191,147]), (1, [262,99,308,90,326,118,294,125,276,128]),
 (1, [290,136,344,158,320,201,262,175]), (.9, [214,0,250,0,260,25,250,30,216,32]),
 (.85, [266,30,284,23,297,50,270,54]), (.7, [300,27,320,24,348,30,337,57,322,60,300,55]),
 (.7, [322,80,342,77,342,105,325,112]), (.5, [365,0,370,0,391,82,376,87]), (.62, [360,0,365,0,375,87,347,80]),
 (.9, [400,97,420,92,416,118,408,120]), (1, [433,95,473,108,457,139,413,126]),
 (1, [495,95,531,82,552,119,516,135]), (.75, [430,10,472,16,464,50,418,42]),
 (.7, [510,30,544,36,540,65,502,60]), (.9, [560,66,588,57,598,90,572,100]),
 (1, [590,202,643,215,622,245,574,227]), (.9, [461,140,480,144,478,154,462,160]),
 (.8, [736,111,778,108,782,140,742,145]), (.7, [829,81,866,58,870,90]), (.6, [866,58,875,85,870,90]),
 (.85, [838,242,868,256,850,265]), (.8, [806,212,816,207,822,214]), (.5, [765,50,812,56,805,75,795,88,760,80]),
 (.6, [790,130,848,140,840,165,790,155]), (1, [187,288,212,285,226,305,186,303]),
 (1, [102,371,123,376,134,391,110,385]), (.62, [134,416,181,405,198,441,145,451]),
 (.7, [100,330,130,320,128,335,100,345]), (.9, [640,19,716,31,715,40,628,28]),
 (.8, [5,38,60,28,135,20,138,26,60,37,8,42]),
 (1, [120,490,135,476,150,474,165,482,235,458,270,447,305,425,312,428,310,433,270,455,165,492,125,498]),
 (1, [297,432,312,425,421,531,470,585,474,600,456,600,430,560,395,525,340,470]),
 (1, [399,392,408,387,470,352,477,356,410,402,402,401]),
 (1, [404,400,414,400,520,480,662,592,662,600,645,600,515,490,410,410]),
]
# Rocks and scrub: snow only on what already catches the light.
ROCKS = [[0,480,120,495,165,496,310,440,332,470,400,545,372,600,0,600], [655,190,900,190,900,262,700,250],
 [555,420,600,430,612,520,566,470], [780,510,900,520,900,580,780,560], [0,95,60,105,80,160,50,150,0,120]]
src = open('src/world.js', encoding='utf8').read()
zone = src[src.index("add(8,"):src.index("add(1,")]
floors = json.loads(re.search(r'floors:(\[\[.*?\]\])', zone).group(1))

def layer(polys, blur):
    im = Image.new('L', (W * K, H * K))
    d = ImageDraw.Draw(im)
    for a, p in polys:
        d.polygon([v * K for v in p], fill=int(255 * a))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(blur * K)), np.float32) / 255

plate = Image.open('public/land08.webp').convert('RGB').resize((W * K, H * K), Image.LANCZOS)
rgb = np.asarray(plate, np.float32) / 255
lum = rgb @ np.array([.28, .6, .12], np.float32)
soft = lambda a, r: np.asarray(Image.fromarray((a * 255).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r * K)), np.float32) / 255
mean = soft(lum, 7)
rng = np.random.default_rng(25)
def noise(cells):
    n = Image.fromarray((rng.random((H // cells + 2, W // cells + 2)) * 255).astype('uint8'))
    return np.asarray(n.resize((W * K, H * K), Image.BICUBIC), np.float32) / 255
n = .5 * noise(23) + .3 * noise(9) + .2 * noise(4)
warm = np.clip((rgb[..., 0] - rgb[..., 2] - .3) * 5, 0, 1)
warm = np.maximum(warm, soft(warm, 5) * 2.4).clip(0, 1)
roof = layer(ROOFS, .7) * np.clip(.62 + (n - .28) * 2.6, 0, 1)
light = np.clip((lum - mean) * 7 + (mean - .13) * 2.1 + (n - .42) * 1.6, 0, 1)
rock = layer([(1, p) for p in ROCKS], 5) * light
flag = layer([(1, [893,108,900,108,900,170,862,230,842,224])], 1.5)
deep = np.maximum(roof, rock * .95) * (1 - warm) * (1 - flag)
# Streets: thick at the walls and in the joints, worn thin where people walk.
walk = layer([(1, p) for p in floors], 2.4)
edge = 1 - soft(layer([(1, p) for p in floors], 0), 13)
joint = np.clip((mean - lum) * 5, 0, .5)
ground = walk * np.clip(.24 + edge * .95 + (n - .46) * 2.1 + joint, 0, 1) * (1 - warm)
ImageDraw.Draw(fount := Image.new('L', (W * K, H * K))).ellipse([v * K for v in (270, 302, 332, 341)], fill=255)
ground *= 1 - np.asarray(fount, np.float32) / 255
basin = layer([(1, [276,322,302,314,330,320,333,330,318,341,292,342,274,334])], 1.5)
deep = np.maximum(deep, basin * (.7 + n * .5))
out = np.stack([deep, ground, mean], -1)
Image.fromarray((out * 255).clip(0, 255).astype('uint8')).resize((W, H), Image.LANCZOS).save('public/snow08.webp', quality=82, method=6)
