# 更新记录

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [0.3.3] - 2026-12-29

### 修复

- skills.sh 搜索请求改带浏览器式 User-Agent，非 200 响应不再静默返回空列表，而是抛出带 HTTP 状态的错误；`/api/search` 失败时向客户端返回 502 与真实原因（`search failed: …`），界面错误区不再只显示泛化文案。

## [0.3.2] - 2026-12-29

### 修复

- 进入「发现技能」页后搜索按钮一直显示「搜索中…」：`searching` 初始值由 `true` 改为 `false`，仅在用户实际发起搜索时置真。

### 新增

- 近一周/近一月下载最多、技能排行榜三个榜单支持「查看更多」展开分页：每页 12 条，提供上一页/下一页按钮与「返回」收起按钮；`/api/discover` 的 `limit` 上限提升至 200（默认 60）。

## [0.3.1] - 2026-12-29

### 新增

- 「发现技能」页默认展示 skills.sh 排行榜数据：新增 `GET /dsh-find-skill-market/api/discover`，返回近一周（7 天）、近一月（4 周）下载量 Top6 与全站累计安装量排行榜 Top6（含每周安装量序列与已安装标记）。
- 客户端发现页改为双板块：「近一周/近一月下载最多」（可切换）与「技能排行榜」（带 #1–#6 名次），不再默认搜索 `skill` 关键词；搜索后仍可一键「返回发现」。
- 新增 `lib/leaderboard.js`：解析 skills.sh 首页内嵌的 `initialSkills` 排行榜数据（600 条，含 8 周周安装量），10 分钟内存缓存，远端失败时回退旧缓存。

## [0.3.0] - 2026-12-29

### 变更

- 插件包名与 DSH bundle 行改为 `dsh-find-skill-market`，Client 模块 ID、locale 命名空间、主面板 key 与 API 前缀同步更名。模型工具名 `skill_find` / `skill_install` / `skill_remove` 与 `/skill` 命令名保持不变。
- 适配 DSH 0.4.0-rc.1：更新 `engines.dsh` 与 `@deepseek-ai/dsh-*` 对等依赖范围，保持 Cordis 4.3 客户端/宿主插槽与路由注册方式。

### 修复

- Windows 上 `findProjectRoot()` 改用 `node:path.dirname`，项目级技能根目录现在能正确找到 `.git` 根。
- 更新临时技能时先注销旧条目再替换目录，避免新文件刚复制就被旧 disposer 删除。
- `/skill install` 与 `/skill update` 传递会话 owner 与取消信号，临时技能随会话结束清理。
- `skill_remove` 在删除前校验技能名并确认目录存在；不存在的 project/global 技能不再误报成功，同时避免路径穿越。
- 修复同名临时技能重装/更新时旧 disposer 删除新文件的问题；替换时先注销旧注册再登记新技能。

### 测试与文档

- 接口冒烟脚本改用新的 API 前缀与 DSH 0.4 对应 skills CLI 命令，Client 渲染冒烟脚本校验新的模块 ID 与 locale 命名空间。
- README 更新为 DSH 0.4.0-rc.1 兼容说明与 `dsh-find-skill-market` 配置示例。

## [0.2.3] - 2026-12-20

### 修复

- **Windows 安装技能时报 `spawn npx ENOENT`**。Windows 上 `npx`/`npm`/`pnpm` 等命令实际是 `.cmd` 批处理入口，`child_process.spawn('npx', …)` 在 `shell: false` 下无法启动它们。`lib/cli.js` 的 `runCli()` 现在按 `PATH × PATHEXT` 解析真实入口：命中 `.cmd`/`.bat` 时经 `cmd.exe /d /s /c` 启动，并对 argv 逐项做 cmd 引号转义；`.exe` 及其他平台仍直接 `spawn`。无法解析时交由 `cmd.exe` 查找并报告原生命令错误。
- **拉取失败时不再遗留临时目录**。`fetchSkillViaCli()` 在 CLI 非零退出或找不到技能目录时删除本次 `fetch-*` 下的临时 `home`/`work` 目录；此前只在成功后清理。

### 文档

- README「官方 skills CLI 依赖」补充 Windows `.cmd` 解析行为、`PATH` 要求与失败清理说明。
- 新增 `CHANGELOG.md`（本文件），并在 README 加入口与 0.2.3 摘要。

### 升级说明

- 从 0.2.2 升级无需改配置，默认 `cliCommand: 'npx -y skills@latest'` 在 Windows 上可直接使用；请确保 `npx.cmd` 所在目录（例如 `D:\nodejs`）位于启动 DSH 的 `PATH` 中。
- 自定义 `cliCommand`（如 `node.exe …/cli.mjs`）完全兼容。
- 在运行中的 DSH Desktop 上替换插件文件后，若界面仍显示旧错误，请完全退出并重启应用（或触发一次 profile 重编译）。

### 验证

- Windows + Node `v26.15.1`：`runCli('npx -y skills@latest', ['--version'])` 返回 `1.11.0`。
- `fetchSkillViaCli('npx -y skills@latest', 'vercel-labs/skills', 'find-skills', …)` 端到端拉取成功（约 4 秒，得到 `SKILL.md`），临时目录均已清理。
- 不存在的命令与不存在的技能名均按预期失败并清理临时目录（遗留 0 个）；`.exe` 直连路径（`node --version`）正常。
- POSIX 分支保持直接 `spawn` 的原有逻辑，本次验证环境为 Windows。
