# Emberfall — Last Light of the Hollow · 构建计划

## 玩法核心循环（一句话）
白天砍树采石摘浆果攒资源，入夜点篝火筑木墙挡狼群，饥饿见底就吃浆果/狼肉回血，活过天数、杀狼、建造都计分。

## 文件清单
- `main.ts` — 参赛程序：复制 game/ + screenshots/ 到 /output（或 MAKEFUN_OUTPUT_DIR），用 vendor/makefun-game.ts 写 dossier.json；标准库 only，确定性输出
- `vendor/makefun-game.ts` — kit 原样复制，不得改
- `game/index.html` — 画布 + 入口 module，无外部引用
- `game/src/config.js` — 常量（世界尺寸、昼夜长度、造价、速度、伤害）
- `game/src/random.js` — mulberry32 种子随机
- `game/src/world.js` — 种子化世界生成（树/石/浆果丛/池塘/草地）与碰撞、结构放置
- `game/src/player.js` — 移动/挥斧采集/进食/建造
- `game/src/wolves.js` — 夜狼 AI（追击、怕火、撞墙、掉狼肉）
- `game/src/audio.js` — WebAudio 合成音效（无音频文件）
- `game/src/input.js` — 键盘/鼠标状态
- `game/src/game.js` — 状态机（标题/游玩/结束）、昼夜时钟、饥饿/生命、刷怪、计分
- `game/src/render.js` — 世界/实体/夜晚光照/天气/HUD/标题/结算绘制
- `game/src/shots.js` — 截图预设（?shot=cover|night|gather|dawn，真实游戏状态快进）
- `game/src/main.js` — 启动、循环、URL 参数
- `serve.ts` — 本地静态服务器（localhost:8080）
- `screenshots/1-cover.jpg` 白天营地全景（角色/篝火/木墙/庇护所/狼影/HUD/物品栏）
- `screenshots/2-night.jpg` 夜晚狼群围攻篝火
- `screenshots/3-gather.jpg` 白天砍树采集
- `screenshots/4-dawn.jpg` 黎明、庇护所、战利品狼肉
- `LICENSE` MIT · `README.md` · `shots.json`

## 验证命令
- `node --check` 各 JS 文件语法（ES module 用 node --input-type=module 抽查，或直接跑浏览器）
- `node serve.ts` 起服，Playwright 打开 `http://localhost:8080/?shot=...&seed=7`，键盘/鼠标玩测：移动、砍树、采浆果、进食、建造 3 种、昼夜切换、夜狼出现、生命/饥饿变化、死亡结算、R 重开
- 截图：Playwright 1280x720 JPEG，逐张目视检查，单张 ≤256 KiB
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` 两次运行，`diff -r out out2` 与 dossier.json 字节一致
- 离线检查：game/ 内无 http/https 引用、无 eval/new Function、无 cookie/service worker
