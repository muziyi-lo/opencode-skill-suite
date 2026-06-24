---
name: opencode-cdp
slug: opencode-cdp
description: "零依赖 CDP 浏览器操控，直接操控 Edge / Chrome。提供 navigate / click / fill / getText / evaluate / screenshot / wait / connect 原子操作。Binary 写磁盘，AI 不代填密码。自包含可移植，即装即用。"
version: 2.0.1
---

# OpenCodeCDP 技能

## 快速启动

用户说 **"打开浏览器"** / **"启动"** / **"connect"** 时执行：

1. **检测端口 9222** — 浏览器是否已在运行（默认端口，可通过 `opencodecdp.config.json` `browser.port` 修改）
   ```bash
   node -e "const port=process.env.CDP_PORT||9222;fetch('http://127.0.0.1:'+port+'/json/version').then(r=>r.json()).then(d=>console.log('Ready:',d.webSocketDebuggerUrl)).catch(()=>console.log('Not ready'))"
   ```
2. **已就绪** → 直接确认
3. **未就绪** → 启动浏览器：
   ```bash
   node cli.js connect --browser=edge
   # 或
   node cli.js connect --browser=chrome
   ```
4. 报告就绪状态（版本、页面数）

## 分析优先原则

AI 是浏览器助手。任何操作前：先分析（getText）、再决策、截图为辅。

## 原语参考

| 原语 | 入参 | 出参 | 触发词 |
|------|------|------|--------|
| `connect` | port?, browser? | `{connected, port, browser, pages, existing, userDataDir}` | "打开"/"启动" |
| `navigate` | url | `{title, url}` | "导航到"/"去"/"打开网站" |
| `click` | selector\|text\|coords | `{target, x, y}` | "点击"/"按" |
| `fill` | selector, value | `{selector, value, elementType}` | "输入"/"填写"/"填入" |
| `getText` | selector? | `string` | "查看"/"读取"/"看看" |
| `wait` | condition, timeout? | `void` | "等待"/"等" |
| `evaluate` | js | `any` | "执行 JS"/"运行" |
| `screenshot` | opts | `{path, size}` | "截图" |

**多步组合：** "搜索/查一下" → navigate → wait → 分析页面 → fill → click

## 基础模块（core/）

| 模块 | 职责 |
|------|------|
| `config.js` | 配置加载：DEFAULTS → opencodecdp.config.json → deepMerge → 路径解析 |
| `cdp-client.js` | WebSocket 长连接：消息路由、自动重连（指数退避+jitter）、命令队列缓存 |
| `browser.js` | 浏览器发现/启动：三平台候选路径 + `where`/`which` 兜底 |
| `session.js` | 多标签页会话：Target 事件自动跟踪、三重加载检测 |
| `logger.js` | 统一日志：`[时间] [级别] [来源] 消息` → stderr + `.opencode/loggers/OpenCodeCDP.log`（CDP token 自动脱敏） |

## 配置

安装后复制技能目录下的 `config.default.json` 为项目根 `opencodecdp.config.json` 并按需调整。`config.js` 从 `process.cwd()` 向上搜索配置文件，支持任意项目。

## 数据存储

| 目录 | 用途 | 安全 |
|------|------|------|
| `data/screenshots/` | 截图输出 | — |
| `data/downloads/` | 浏览器下载 | — |
| `data/collected/` | 文档采集 | — |
| `data/browser-profile/` | 浏览器 Profile（Edge/Chrome 隔离） | ⚠️ 含 cookies/session，多用户机器需用 `--incognito` 或事后清理 |
| `data/.active-session.json` | CLI 会话持久化 | 含端口/PID/时间戳 |

## 所需权限

技能使用 `spawn`/`execFileSync`（启动浏览器）、`fetch`/`WebSocket`（CDP 连接）、`ReadFileSync`/`WriteFileSync`/`mkdirSync`（配置/截图/日志）。需声明权限：

- `bash: allow` — 启动浏览器进程（spawn/execFileSync）
- `network: allow` — CDP WebSocket + HTTP 端点通信
- `edit: allow` — 写截图、日志、active-session、下载文件
- `read: allow` — 读配置、页面源码
- `external_directory: ask` — browser profile 在项目外时需确认

## 安全注意事项

- **日志安全**：CDP WebSocket URL 在日志中自动脱敏（仅保留端口，mask token），日志目录设严格权限
- **evaluate 原语**：`evaluate` 在页面上下文执行任意 JS，具有破坏性。仅执行 AI 自身构造的代码，不传入用户原始输入
- **waitForFunction**：仅接受单表达式（无分号/换行），防止多语句注入
- **Browser Profile**：`data/browser-profile/` 存储 cookies/session。多用户机器上存在认证泄漏风险，建议使用 `--incognito` 模式或事后清理
- **端口暴露**：CDP 端口绑定 `127.0.0.1`，`--remote-allow-origins` 仅允许 `ws://127.0.0.1:<port>`。不要在不可信网络环境开放端口
- **run 命令**：仅接受 `[a-zA-Z0-9_-]` 字符的脚本名，禁止路径遍历
- **AI 不代填密码** — 引导用户手动登录，profile 保留登录态

## CLI

```bash
node cli.js connect [--browser=edge|chrome]
node cli.js navigate <url>
node cli.js click <target>
node cli.js fill <sel> <val> [--submit=true]
node cli.js text [selector]
node cli.js wait <sel> [ms]
node cli.js eval <js>
node cli.js screenshot [name] [--full=true]
node cli.js run <name> [--key=val]
```

## 重要原则

1. **Binary 写磁盘** — 截图/下载只返回路径和大小
2. **AI 不代填密码** — 引导用户手动登录，profile 持久化保留登录态
3. **零外部依赖** — 只 import Node.js 内置模块
4. **自包含可移植** — 所有路径为相对路径；`findProjectRoot()` 从 `cwd()` 向上搜索

## 故障排除

| 问题 | 处理 |
|------|------|
| 启动超时 (15s) | 检查 Edge/Chrome 是否安装，或通过 browserPath 指定路径 |
| 端口 9222 占用 | 检查是否已有浏览器实例，换端口或杀死旧进程 |
| WebSocket 连接失败 | 确认浏览器以 `--remote-debugging-port` 参数启动 |
