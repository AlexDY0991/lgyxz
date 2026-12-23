# 宣传片

全片由代码生成：画面在浏览器里逐帧计算，配乐和音效由乐谱与合成器写出。英雄立绘的放大、抠图、景深都在本机完成，不上传到任何外部服务。旁白是唯一的外部调用，发送的文字里没有人名。

片长 104 秒，30 帧，画幅 1920×816，成片加黑边到 1920×1080。

| 文件 | 用途 |
|---|---|
| `shots.js` | 整条时间线：每个镜头、字幕、调色 |
| `engine.js` `kit.js` `main.js` | 渲染器：立绘视差与重新打光、粒子、云海与黑日、冰霜、镜头光晕 |
| `dragon.py` `dragon.js` `solid.js` `mesh.py` | 金龙、铜钟、立体片名 |
| `stage.js` `play.mjs` | 用游戏自己的规则和画面拍实战，逐帧存图 |
| `gear.js` | 装备图标墙 |
| `prep.py` | 立绘放大、抠图、景深 |
| `voice.py` `score.py` | 旁白；配乐、音效、混音 |
| `jimeng.md` | 即梦生成配乐、旁白的提示词与用法（现用版本） |
| `render.mjs` | 出静帧和整片帧 |
| `cut.sh` | 合成 mp4 |

## 重新出片

素材缓存在 `TRAILER_CACHE`（默认 `build/trailer`，不进仓库）。需要 `fluidsynth`、MuseScore General 音色库、`ffmpeg`、Python 的 `onnxruntime opencv-python scipy scikit-image fonttools mido pyloudnorm`。

1. 字体放进 `fonts/`：`ma-shan-zheng-400`、`noto-serif-sc-600`、`noto-serif-sc-900`、`cinzel-600`（fontsource 的 ttf）。
2. 模型放进 `dl/`：`model.onnx`（Real-ESRGAN general x4v3）、`birefnet_lite.onnx`、`depth.onnx`（Depth Anything V2 small）、`lama.onnx`。
3. `prep.py` 依次跑 `up`、`matte`、`depth`、`smooth`、`fill`；三位主角再跑 `big`。`dragon.py $TRAILER_CACHE/art/dragon.bin` 生成龙头。
4. `node play.mjs longge1,longge2,…`，片段名单在 `stage.js`。
5. `python3 voice.py $TRAILER_CACHE/snd`，再 `python3 score.py $TRAILER_CACHE/snd $TRAILER_CACHE/snd/mix.wav`。
6. `node render.mjs frames $TRAILER_CACHE/f 0 3120`（可分段并行，已有的帧会跳过；改了镜头加 `AGAIN=1` 重画那一段）。
7. `./cut.sh 龙哥传说.mp4`

看单帧：`node render.mjs stills out.jpg 30,45,92 2 .5`

## 改内容时注意

- 出场顺序：龙哥第一，茉莉、大柒其次，其他英雄随后。合影里龙哥居中，茉莉、大柒在两侧。
- 三位主角的台词用的是 `public/audio` 里的原声，字幕要和录音一致。
- 片中的数字（11 位英雄、63 项技能、228 款装备）来自当前版本，更新后要一起改。
