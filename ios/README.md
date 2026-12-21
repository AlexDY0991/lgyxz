# 龙哥英雄传 · iPhone 测试版

横屏，iOS 17 或更高版本。客户端资源随 App 打包，联机默认连接 https://game.pipimj.com/ 。网页版和 App 使用同一个联机账号、角色与世界。离线角色只保存在各自的设备中。

## Xcode 真机运行

选择 Longge 和目标 iPhone，按 ⌘R 安装启动。共享方案默认直接启动，避免调试器连接时卡在系统加载阶段。需要 Swift 断点时，进入 Product → Scheme → Edit Scheme → Run → Info，勾选 Debug executable。若旧调试停在 dyld，先用 ⌘. 停止，再从手机桌面打开游戏。无需删除 App。

## 生成测试包

在装有 Xcode 的 Mac 上，使用 Node.js 22.13 或更高版本。先在 Xcode 里登录 Apple 开发者账号，确认目标 iPhone 已登记，签名证书与描述文件可用。

从仓库根目录运行

```sh
npm ci
DEVELOPMENT_TEAM=你的团队ID npm run ios:package
```

每次更新客户端都要重新打包。脚本会构建 Release，解包验证签名和游戏资源，通过后才替换 `../output/iOS/最新版` 内的 IPA，并复制安装脚本。可通过 `OUT_DIR` 指定其他目录。请勿把签名包提交到仓库。

## 安装

将手机连接到 Mac 并解锁，首次连接要信任电脑，并在「设置 → 隐私与安全性」开启开发者模式。在「最新版」中双击「安装到iPhone.command」，输入设备序号并回车。未登记的设备不能直接安装此开发签名包。

协议有变动时先同步服务器，再刷新浏览器和安装新版 App。服务器更新命令不会更新手机内置的客户端文件。

## 本地测试

`node build.mjs && npm test && npm run test:touch` 检查游戏逻辑和双指触控。浏览器测试需要 Playwright Chromium 或 Microsoft Edge。用 Xcode 打开 `ios/Longge.xcodeproj` 可调试模拟器，仅模拟器 Debug 支持启动参数 `-LocalWorld` 连接本机 43971 端口的测试服。

## 字体与触控测试

标题使用 Noto Serif SC 600 的中文子集（@fontsource/noto-serif-sc 5.3.2）和 Cinzel 600 拉丁字符（@fontsource/cinzel 5.3.1）。两者均按 SIL OFL 1.1 许可分发，授权文本在 `public/fonts/` 并随 HTML 打包。正文和未收录的人名使用系统字体。网页版由同源服务器提供 WOFF2，iPhone 和离线版本在构建时内嵌字体。

运行 `node build.mjs && npm run test:handheld` 可在内存测试服验证 3 倍屏、登录、角色创建、组队与跨端交易。运行 `npm run test:touch` 检查双指操作、锻造、仓库及拆解。两项测试均使用独立的浏览器环境。
