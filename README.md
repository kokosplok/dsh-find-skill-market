# dsh-find-skill-market · 技能市场

[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.4.0--rc.1-4F6EF7)](https://github.com/deepseek-ai/deepseek-harness)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

把 [vercel-labs/skills](https://github.com/vercel-labs/skills) 开放 Agent Skills 生态接进 **DeepSeek Harness（DSH）** 的可视化技能市场。它是 [Moximxxx/dsh-find-skill](https://github.com/Moximxxx/dsh-find-skill) 的增强分支：保留原有 `skill_find` / `skill_install` / `skill_remove` 工具与 `/skill` 命令，并新增桌面侧栏入口、可视化市场面板、Plugins 标签页与浏览器 API。

适配 **DSH 0.4.0-rc.1**，`package.json` 声明 `engines.dsh: ^0.4.0-rc.1` 及匹配的 `@deepseek-ai/dsh-*` 对等依赖，无需版本豁免即可安装和加载。

当前版本：**0.3.3**（2026-12-29）— 搜索链路带 UA 头并向上暴露真实错误原因。完整记录见 [CHANGELOG.md](CHANGELOG.md)。

---

## 界面与入口

| 位置 | 说明 |
|---|---|
| Desktop 左上角侧栏 | 「技能市场」入口（星芒图标），位于「插件市场」与「自动化任务」之间 |
| 主面板 | 搜索 skills.sh、快捷搜索词、结果卡片、一键安装到全局、已安装列表与移除 |
| Plugins 页面 | 已注册独立的「技能市场」标签页；同时 bundle 带专属图标、中文/英文标题与描述 |
| 模型工具 | `skill_find`、`skill_install`、`skill_remove`（temp / project / global 三种作用域） |
| 斜杠命令 | `/skill find | install | update | sync | remove | list` |

### 市场面板功能

- 搜索框实时查询 skills.sh 搜索 API，展示技能名、来源仓库、安装量
- 快捷词：`pdf`、`react`、`frontend design`、`testing`、`security`、`docs`
- 「安装到全局」一键调用官方 `skills` CLI，把技能装入托管目录并立即刷新「已安装」
- 「已安装」标签页列出全局技能的来源、描述、安装日期，并提供移除按钮（点击即调用移除接口）
- 加载骨架、安装/移除中状态、成功/失败 Toast、空状态、错误重试
- 跟随宿主浅色/深色主题的 `--dsw-*` 设计令牌；界面文案走 Client locale 服务（内置中文、英文）

---

## 安装

### 从本仓库安装（推荐）

```bash
# Web / 其他 profile
dsh plugin --profile web add https://github.com/kokosplok/dsh-find-skill-market

# 验证组合中包含该插件
dsh --profile web --dump-config | grep dsh-find-skill-market
```

Desktop profile 由 Electron 应用独占，`dsh plugin --profile desktop` 会被拒绝；请在 Desktop 的 **插件 → 添加插件** 中填入本仓库地址，或在开发时把本地目录作为 bundle 安装。

### 从源码 / 本地目录

```bash
git clone https://github.com/kokosplok/dsh-find-skill-market.git
cd dsh-find-skill-market
pnpm install
# 然后任选其一：
#  - 在 Desktop 的 插件 → 添加插件 中选择该目录
#  - dsh plugin --profile <profile> add /abs/path/to/dsh-find-skill-market
```

> Desktop 由应用管理时请使用 **Plugins → Add plugin**（或本仓库作者使用的 `plugin_manager` `install_bundle`），不要直接改 profile。

### 官方 skills CLI 依赖

插件通过 [vercel-labs/skills](https://github.com/vercel-labs/skills) 的 CLI 拉取技能，默认命令为：

```text
npx -y skills@latest
```

Windows 上 `npx`/`npm` 是 `.cmd` 批处理入口（如 `D:\nodejs\npx.cmd`），直接用
`child_process.spawn('npx', …)` 会得到 `spawn npx ENOENT`。本插件会按 `PATHEXT`
解析真实入口，并在需要时经 `cmd.exe /d /s /c` 启动；请确保 `npx.cmd` 所在目录
位于启动 DSH 的 `PATH` 中即可。失败时插件会清理本次拉取的临时目录。

如果机器上没有 `npx`/`npm`，任选其一：

1. 给 Node 环境安装 npm（自带 `npx`）；
2. 或全局安装 `skills` 后把 `cliCommand` 改为可执行文件路径；
3. 或像下面这样指向固定版本的本地 CLI（Windows 示例，路径按实际安装位置替换）：

```yaml
# cordis.patch.yml（用户覆盖层）
- id: dsh-find-skill-market
  name: "dsh-find-skill-market"
  config:
    cliCommand: 'C:\path\to\node.exe C:\path\to\skills-cli\node_modules\skills\bin\cli.mjs'
```

`cliCommand` 按空白切分为可执行文件与固定参数，路径中不要包含空格。

---

## 配置

所有字段可选，括号内为默认值；写入 profile 的 `cordis.patch.yml` 对应 `dsh-find-skill-market` 行即可。

| 字段 | 默认值 | 含义 |
|---|---|---|
| `searchApiBase` | `https://skills.sh` | 搜索 API 基址（与官方 CLI `find` 同源） |
| `searchLimit` | `20` | 每次搜索返回的最大候选数（1–100） |
| `prioritySources` | `['vercel-labs','vercel','anthropics','microsoft','google','github']` | 优先展示的来源 owner，其余按安装量降序 |
| `cliCommand` | `npx -y skills@latest` | 拉取技能所用的官方 CLI 命令 |
| `installDefaultScope` | `temp` | 模型调用未指定作用域时的默认值 |
| `projectSkillRoot` | `.dsh/skills-bridge` | 项目级托管根目录（相对 Git 根） |
| `globalSkillRoot` | `<dshHome>/skills-bridge/global` | 全局托管根目录 |
| `tempSkillRoot` | `<dshHome>/skills-bridge/tmp` | 临时技能物化根目录 |
| `providerRank` | `350` | 托管技能 provider 的候选排序权重 |
| `compactDisposePolicy` | `keep` | 会话压缩时对临时技能的策略：`keep` / `dispose` / `ask` |
| `registerFindTool` / `registerInstallTool` / `registerRemoveTool` | `true` | 是否注册对应模型工具 |
| `registerCommand` | `true` | 是否注册 `/skill` 命令 |

说明：可视市场的安装按钮固定写入持久化的 `global` 作用域（所有会话可用）；`temp`（仅当前会话）与 `project`（随工作区共享）仍可通过 `skill_install` 工具或 `/skill install --scope ...` 使用。

---

## 浏览器接口

可视面板由 Host 侧的同源 JSON 路由驱动（注册在 `webServer`，沿用宿主会话认证）：

| 方法 | 路径 | 请求 / 参数 | 返回 |
|---|---|---|---|
| `GET` | `/dsh-find-skill-market/api/search` | `q`（必填）、`limit`（1–50）、`owner`（可选） | `{query,count,candidates:[{id,name,installs,source,url,installed}]}` |
| `GET` | `/dsh-find-skill-market/api/discover` | `limit`（1–200，默认 60） | `{generatedAt,limit,weekly:[...],monthly:[...],leaderboard:[...]}`，每项含 `id,name,source,installs,weekly[8],weeklyTotal,installed` |
| `GET` | `/dsh-find-skill-market/api/installed` | — | `{skills:[{name,description,source,installedAt,scope}]}` |
| `POST` | `/dsh-find-skill-market/api/install` | `{source, skill?, scope?: "global"}` | `{installed:true,name,scope,path,description}` |
| `POST` | `/dsh-find-skill-market/api/remove` | `{name, scope?: "global"}` | `{removed:true,name,scope}` |

- 技能名做正则校验，拒绝路径穿越
- 请求体上限 64 KiB，错误以 `{error}` + 合适状态码返回
- 未认证请求返回宿主的 `401 unauthorized`；桌面/网页客户端携带会话凭据访问
- 安装/移除后调用托管 provider 的失效通知，技能目录即时更新

---

## 目录结构

```text
dsh-find-skill-market/
├─ package.json            # 版本、engines.dsh、peerDependencies、dsh.bundle/client 清单
├─ cordis.patch.yml        # 插入 dsh-find-skill-market 插件行
├─ icon.svg                # Bundle 图标（Plugins 列表与详情使用）
├─ locale/{zh,en}.json     # Bundle 展示标题、描述
├─ client/client.js        # 浏览器半：侧栏图标、主面板、Plugins 标签页
├─ lib/
│  ├─ index.js             # Host 入口：provider、工具、命令、市场路由
│  ├─ market-api.js        # 浏览器 JSON 路由（search/installed/install/remove）
│  ├─ tools.js             # skill_find / skill_install / skill_remove
│  ├─ command.js           # /skill 命令
│  ├─ install.js           # 安装 / 移除 / 更新 / 同步
│  ├─ search.js            # skills.sh 搜索与优先级排序
│  ├─ provider.js          # ctx.skills 托管 provider
│  ├─ roots.js / temp.js / cli.js / frontmatter.js / metadata.js / lifecycle.js / config.js
│  └─ *.d.ts               # 类型声明
├─ scripts/
│  ├─ smoke-market-api.mjs    # 接口端到端冒烟（隔离目录，9 项检查）
│  └─ smoke-client-render.mjs # React 19 服务端渲染冒烟（4 项检查）
├─ pnpm-lock.yaml          # 锁定依赖（DSH 0.4.0-rc.1 对等包）
├─ CHANGELOG.md            # 版本更新记录（0.2.3 起）
├─ LICENSE                 # MIT（保留上游版权）
└─ README.md
```

`lib/` 中的上游模块以编译后的 ESM JavaScript 形式发布，与 npm 包 `dsh-find-skill@0.2.1` 的发布产物一致；`market-api.js`、`client/client.js`、图标、locale 与测试脚本为本分支新增或更新；自 0.2.3 起 `lib/cli.js` 包含 Windows `.cmd` 启动与失败清理修复。

---

## 兼容性

| 项目 | 值 |
|---|---|
| DSH | `0.4.0-rc.1`（`engines.dsh: ^0.4.0-rc.1`） |
| Node | `^22.19.0 \|\| >=24.0.0` |
| `@deepseek-ai/cordis` | `^4.3.0`（实际验证 4.3.0） |
| `@deepseek-ai/dsh-tools` / `dsh-skill` / `dsh-home-paths` / `dsh-commands` | `^0.4.0-rc.1` |
| `@deepseek-ai/schemastery` | `^3.18.1`（锁定 3.20.1） |
| 浏览器运行时 | 宿主注入的 React 19；不额外打包 React，不直接依赖 `ui-primitives` |
| 版本豁免 | 不需要；`compatibility.json` 为空即可加载 |

从上游 0.2.1 升级时的主要适配：旧版声明仅覆盖 `@deepseek-ai/dsh-* ^0.1.0-rc.6`，在 0.3.0-rc.4 上会被兼容性检查拒绝。0.2.x 将 `engines.dsh` 与全部 DSH 对等依赖更新到 0.3.0-rc.4。0.3.0 起包名改为 `dsh-find-skill-market`（与仓库名一致），并适配 DSH 0.4.0-rc.1：更新兼容声明与 Client 模块 ID、API 前缀、Windows 项目根解析、临时技能更新/移除校验及会话级临时技能注册。

---

## 开发与测试

```bash
pnpm install
pnpm peers check

# 1) 浏览器半：在 Node 中加载 client.js 工厂并用 React 19 渲染三个注册组件
node scripts/smoke-client-render.mjs

# 2) 市场接口：假 webServer 挂载路由，隔离 global 根执行 搜索→安装→列表→移除
#    需要本机可用的 skills CLI（默认 `npx -y skills@latest`；可用 SKILLS_CLI_COMMAND 覆盖）
node scripts/smoke-market-api.mjs
```

测试脚本会自行清理 `.smoke-tmp`；`smoke-market-api.mjs` 只操作隔离目录，不会改动真实的全局技能目录。

---

## 更新记录

完整记录见 [CHANGELOG.md](CHANGELOG.md)。

### 0.3.3 — 2026-12-29

- skills.sh 搜索 fetch 增加 User-Agent 与 accept 头；非 200 抛出 `skills.sh search returned HTTP <status>`。
- `/api/search` 捕获上游错误并返回 502 `{error:"search failed: …"}`，客户端直接展示根因。

### 0.3.2 — 2026-12-29

- 修复进入发现页后搜索按钮一直显示「搜索中…」且禁用的问题（`searching` 初始值改为 `false`，仅在实际搜索时置真）。
- 近一周/近一月下载最多与技能排行榜新增「查看更多」：展开后分页显示（每页 12 条），提供上一页/下一页与「返回」按钮；`/api/discover` 上限提升至 200（默认 60）。

### 0.3.1 — 2026-12-29

- 新增 `/api/discover` 接口与 `lib/leaderboard.js`，解析 skills.sh 首页内嵌排行榜（总安装量 + 8 周周安装量，600 条，10 分钟缓存）。
- 「发现技能」页默认展示「近一周/近一月下载最多」Top6（可切换）与「技能排行榜」Top6（带名次），搜索后提供「返回发现」。
- 市场接口冒烟测试扩展至 11 项检查。

### 0.3.0 — 2026-12-29

- 包名、bundle 行 ID、Client 模块 ID、locale 命名空间、侧栏/主面板 key 与 API 前缀统一改为 `dsh-find-skill-market`；仍保留 `skill_find` / `skill_install` / `skill_remove` 工具及 `/skill` 命令名。
- 适配 DSH 0.4.0-rc.1：`engines.dsh` 与 DSH 对等依赖更新到 `^0.4.0-rc.1`，Cordis 对等依赖更新到 `^4.3.0`。
- 修复 Windows 上项目根向上查找 `.git` 失败（改用 `node:path` 的 `dirname`）。
- 修复更新临时技能时把刚复制的新文件删掉的问题；`/skill` 的安装/更新现在传递会话 owner 与取消信号。
- 修复 `skill_remove` 对不存在的 project/global 技能仍返回成功的问题，并校验技能名防止路径穿越。
- 同步更新接口冒烟脚本、Client 渲染冒烟脚本与文档。

### 0.2.3 — 2026-12-20

- 修复 Windows 上安装技能报 `spawn npx ENOENT`：按 `PATH × PATHEXT` 解析 `.cmd`/`.bat` 入口并经 `cmd.exe /d /s /c` 启动，`.exe` 与其他平台仍直接 `spawn`。
- 拉取失败时清理 `fetch-*` 临时 `home`/`work` 目录，不再遗留空目录。
- README 补充 Windows `npx.cmd` 依赖与 `PATH` 说明。

---

## 设计说明

- **Host 持有能力，Client 只发请求**：CLI、托管根目录、provider 失效都在 Host；浏览器半不直接读写文件系统。
- **保留上游模型工具语义**：`skill_find` 仍只在没有现成工具/技能时使用；`skill_install` 未指定作用域时按配置默认；临时技能随会话销毁/压缩策略清理。
- **可视市场固定全局安装**：与插件市场的一键安装体验一致，避免把 UI 点击绑定到某一个会话的生命周期。
- **主题与本地化**：颜色使用 `--dsw-alias-*` 等宿主令牌并提供回退值；中文/英文文案由 `ctx.locale` 注册与绑定。
- **安全边界**：接口依赖宿主认证；移除与安装名称做校验；安装内容来自 skills.sh 生态的官方 CLI，与上游行为一致。

---

## 致谢与许可

- 上游项目：[Moximxxx/dsh-find-skill](https://github.com/Moximxxx/dsh-find-skill)（工具、provider、CLI 集成与 `/skill` 命令）
- 技能生态与 CLI：[vercel-labs/skills](https://github.com/vercel-labs/skills)、[skills.sh](https://skills.sh)
- 可视化增强分支：[kokosplok/dsh-find-skill-market](https://github.com/kokosplok/dsh-find-skill-market)

MIT License，保留原上游版权声明，详见 [LICENSE](LICENSE)。
