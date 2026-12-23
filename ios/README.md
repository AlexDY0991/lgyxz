# 龙哥传说 · iPhone 测试版

横屏，iOS 17 或更高版本。从 0.5.3 起，App 启动时从 https://game.pipimj.com/ 加载游戏。网页版和 App 共用联机账号、角色和世界。请在旧版上直接覆盖安装一次，无需删除 App。

## 在线更新与断网游玩

- 管理员在服务器执行 `longge-update`，完成后玩家完全退出并重新打开 App 即可获取新网页。停在标题页且没有弹窗时，切到后台至少 30 秒再回来也会重新请求。游戏过程中不会因检查更新主动刷新页面，服务器重启仍可能导致掉线。
- App 核对网页和脚本的构建版本，等首帧画面出现再显示游戏。服务器仍是旧网页时，临时使用包内客户端联机。网页不可用、脚本缺失、版本不匹配或启动超时，会尝试打开包内单机版。网络恢复后，在标题页点「重新连接」。
- 单机角色只保存在本机，不能与联机角色合并。断网不会将进行中的联机角色转到单机。更新原生功能、内置单机版或更换到期签名需重新打包安装。
- 服务器构建用 `node build.mjs --fast`。脚本和资源 URL 带内容版本，标题页只请求背景图、字体和脚本，角色大图在选中时加载。反向代理应保留查询参数，首页和脚本需允许重新验证。
- 地图分块可存为 `public/land20_0_1.webp`，渲染时用 `link('land20_0_1')` 获取地址。以 land、数字、下划线开头的分块只在线提供。地图渲染器负责选择可见块和释放纹理。请为包内单机版保留可玩的整图或另配离线地图。

## Xcode 真机运行

选择 Longge 和目标 iPhone，按 ⌘R 安装启动。共享方案默认直接启动，避免调试器连接时卡在系统加载阶段。需要 Swift 断点时，进入 Product → Scheme → Edit Scheme → Run → Info，勾选 Debug executable。若旧调试停在 dyld，先用 ⌘. 停止，再从手机桌面打开游戏。无需删除 App。

## 发给别人在 Xcode 里打开的工程包

`npm run ios:kit` 生成 `build/Longge-iOS-版本-构建号.zip`。游戏内容已经在包里，打开的人不需要 Node。解压后选好自己的团队，就能装到手机或归档上传 TestFlight，步骤见 `ios/上传步骤.txt`，包里也有一份。这一步在 Linux 上也能运行。

## 生成测试包

在装有 Xcode 的 Mac 上，使用 Node.js 22.13 或更高版本。先在 Xcode 里登录 Apple 开发者账号，确认目标 iPhone 已登记，签名证书与描述文件可用。

从仓库根目录运行

```sh
npm ci
DEVELOPMENT_TEAM=你的团队ID npm run ios:package
```

脚本会构建 Release，解包验证签名和游戏资源，通过后才替换 `../output/iOS/最新版` 内的 IPA，并复制安装脚本。可通过 `OUT_DIR` 指定其他目录。请勿把签名包提交到仓库。

## 安装

将手机连接到 Mac 并解锁，首次连接要信任电脑，并在「设置 → 隐私与安全性」开启开发者模式。在「最新版」中双击「安装到iPhone.command」，输入设备序号并回车。未登记的设备不能直接安装此开发签名包。

协议有变动时先同步服务器，再刷新浏览器或重启 0.5.3 及以上版本的 App。服务器更新不会改写已安装的单机版。

## 本地测试

`node build.mjs && npm test && npm run test:touch` 检查游戏逻辑和双指触控。浏览器测试需要 Playwright Chromium 或 Microsoft Edge。用 Xcode 打开 `ios/Longge.xcodeproj` 可调试模拟器，仅模拟器 Debug 支持启动参数 `-LocalWorld` 连接本机 43971 端口的测试服。

在已启动的模拟器上安装一次 Debug 版，保持本机 43971 端口空闲，从仓库根目录运行 `node qa/ios-update.mjs "iPhone 17"`，可替换为实际模拟器名称。测试使用本地网站模拟连续更新、版本冲突、脚本缺失和服务器维护。检查 `build/ios-update/` 中 A、B 两张标题图和三张单机回退图。

## 字体与触控测试

标题使用 Noto Serif SC 600 的中文子集（@fontsource/noto-serif-sc 5.3.2）和 Cinzel 600 拉丁字符（@fontsource/cinzel 5.3.1）。两者均按 SIL OFL 1.1 许可分发，授权文本在 `public/fonts/` 并随 HTML 打包。正文和未收录的人名使用系统字体。网页版与 App 在线模式由同源服务器提供 WOFF2，包内单机版在构建时内嵌字体。

运行 `node build.mjs && npm run test:handheld` 可在内存测试服验证 3 倍屏、登录、角色创建、组队与跨端交易。运行 `npm run test:touch` 检查双指操作、锻造、仓库及拆解。两项测试均使用独立的浏览器环境。
