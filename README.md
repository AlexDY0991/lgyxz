# 龙哥英雄传 · 第十三响

## 先开游戏
- 个人试玩，双击 build/龙哥英雄传-直接游玩.html。浏览器需要支持 WebGL 2。游戏默认静音。
- 本机网页，安装 Node.js 22.13 以上版本后，在本目录运行 node build/room.mjs，浏览器打开 http://127.0.0.1:43971/ 。Mac 可双击「启动游戏.command」。随包已编译，无需下载依赖。
- 同一可信局域网，房主运行「局域网开房.command」。朋友使用终端显示的局域网地址，打开「好友联机」。此方式使用 HTTP，请只在可信网络中运行。停止服务按 Ctrl+C。切换启动方式前先停止旧服务。
- 跨地区需要一台所有人可访问的服务器。此包未开设公网服务，未接入其他应用或阿里云账号。
- 两种网页入口的单人存档各自保存在浏览器。标题页左下角的下载图标可导出和导入。正式联机只读取房主服务器保存的进度。登录密钥相当于密码，请勿发给朋友。

## 十分钟内试什么
1. 选「踏上旅程」试一名英雄，按 G 追踪第一对敌人。点怪会追击，WASD 移动，Shift 奔跑。Q、E、R、T 是四格技能，空格翻滚，1 喝药，F 互动。
2. 按 M 切换目的地。当前实景可点地图寻路，可到港口试用传承技能。B 管理装备与心愿，K 重组，C 换人，J 查看手册。鼠标移动模式在设置中切换，技能键会变为 QWER。
3. 选「满级试炼」，使用独立进度体验所有传承技能和十二件传说装备。按 P 选多人副本、队伍人数，再开始演练。随行队友不产生多人本掉落。
4. 正式联机选「好友联机」，同一种模式下，房主留空房间码，创建房间。P 复制邀请链接。伙伴加入后，满级成员在 P 就绪，发起人可提前出发。

## 审查路径
先打开「审查入口.html」。页面离线可用，能直接查源码、查看原画与地图、核对掉率并跳转文件。设计参数以 src/design.json 为基准，战斗判定以可执行代码为准。文件清单和 SHA-256 位于 SHA256SUMS.txt。

| 范围 | 文件 |
| --- | --- |
| 人物、技能、掉落与对应参考 | src/design.json、src/core.js |
| 计算伤害、技能、传承与装备联动 | src/combat.js、src/loot.js |
| 四个副本、十四张地形、路线及怪群 | src/world.js、src/nav.js、src/journey.js、src/encounters.js |
| 权威模拟、房间、登录与事务 | src/game.js、server.mjs、src/records.js |
| 键鼠、声音、绘制和联机客户端 | src/client.js、src/controls.js、src/door.js、src/wire.js、src/sound.js |
| 视觉与交互 | src/terrain.js、src/models.js、src/props.js、src/patina.js、src/surface.js、src/weather.js、src/ui/ |
| 原始生成美术与运行时纹理 | art/、public/、tools/pack.mjs |
| 可复现检查 | qa/、docs/验收记录.md |
| 已编译可运行文件 | build/ |
| 开源声明 | licenses/ |

## 从源码构建
在工程目录执行 npm ci，再执行 npm run build。开发依赖需访问 npm。生成网页脚本、可移植的房间服务与离线单文件。需要重制游戏纹理时先运行 npm run pack。默认分发包已有全部运行纹理。原画另有探索稿，未全部用于游戏。审查入口用 npm run review 更新。

## 运行测试
- npm test 验证 14 张地形及临时数据库的真实房间。
- npm run test:combat 以七个英雄逐个走主线、单人本和四人团队本。
- node qa/runs.mjs M2 all 6 --bots 验证每名玩家带五名电脑队友。
- npm run test:browser 验证离线文件。npm run test:party 开七个独立浏览器环境测试邀请与集结。默认使用 macOS Edge，也可设置 BROWSER_BIN 为 Chromium 或 Edge 可执行文件路径。测试使用隔离环境并静音。大量浏览器会占用内存。
- node qa/offscreen.mjs gameplay 3 4 6 7 生成用于检查构图的首领测试场景，会直接切到战场。它和从头打通的模拟分别记录。

## 隐私
审查包含有以朋友形象为基础的美术。仅供项目团队内部使用。未打包参考照片、浏览器资料、登录凭据、线上用户数据或云服务配置。分享时请检查范围。只需邀请好友玩时，发送房间链接即可。不要把整个工程目录作为网站根目录。
