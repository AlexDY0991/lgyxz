# 飞行挑战（CoolFly Dream ST）

玩家在云冠港找试飞员「凌空」对话进入。飞行游戏本身来自 `AlexDY0991/productvideo` 仓库的 `dream-st-coast`（提交 `b98deb9`），在这里只加了手机操作和与龙哥传说的连接。

## 文件

- `game/`：原游戏的页面、样式和脚本，照搬。只改了 `js/main.js` 两处（都有中文注释）：把触屏输入交给 `G.dev`；一帧最长时间由 0.05 秒改为 0.1 秒，低帧率时计时仍与真实时间一致。
- `pad.html`、`pad.css`、`pad.js`：手机摇杆和三个大键、返回按钮、成绩与排名、来电提醒。
- `build.mjs`：把上面的文件合成三个带内容编号的文件，`npm run build` 时自动做。
- `fonts.py`：改了飞行游戏里的文字后，用它重做 `public/sky/` 里的字体。
- 图片和字体在 `public/sky/`；港口里的人物图是 `public/npc10.webp`，由游戏里的飞机模型渲染。

## 在龙哥传说里

- `src/sky.js`：总开关 `SKY_OPEN`、六条航线、成绩判定、排行排序。航线数据必须和 `game/js/levels.js` 一致，`qa/sky.mjs` 会对照。
- `src/ui/airfield.js`：凌空的页面，以及盖在游戏上的飞行层。
- `server.mjs` 的 `fly`：成绩由服务器的时钟判定，飞得比时钟快、比飞机最快速度还快的都不算；网络断了没收到回答时，同一次成绩再问一次，答案不变。
- 成绩存在角色的 `sky` 里：六个数，单位百分之一秒，0 是还没飞完。
- iPhone App 会拦下内嵌页面打开的任何网址，所以飞行页的内容是先取回来再写进内嵌页，不能改成直接打开网址。

## 更新原游戏

1. 用新版 `src/` 覆盖 `game/`（`index.html` 改名 `page.html`），重新加上面那两处改动。
2. 航线有变，同步 `src/sky.js` 的 `COURSES`。
3. 文字有变，重做字体。
4. 跑 `npm run test:sky`。

## 许可

three.js r159（MIT，许可文字在 `game/js/lib/three.LICENSE`）；Noto Sans、Noto Sans SC（SIL OFL 1.1）。
