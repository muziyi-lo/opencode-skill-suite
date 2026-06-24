# Changelog — opencode-cdp

## v2.0.1 (2026-06-19)

深度审查修复 — skill-review 审计发现 41 条问题，全部 5 阶段 34 项修复：

- **安全**: 日志 wsUrl token 脱敏 + 目录 0700 权限
- **安全**: `waitForFunction` 多语句注入防护（拒绝分号/换行 + IIFE 包裹）
- **安全**: `--remote-allow-origins=*` → `ws://127.0.0.1:<port>`
- **安全**: `run` 命令路径遍历校验（白名单 + 根目录边界）
- **安全**: SKILL.md 新增 `## 安全注意事项` 段（7 条规则）
- **新增**: `--incognito` 模式，跳过 browser profile 持久化
- **新增**: `automations/_template.js` 示例脚本
- **新增**: CHANGELOG.md（首个版本追溯）
- **修复**: `#waitForLoad` setInterval 泄漏 → setTimeout 递归
- **修复**: `ensureSession` 静默吞异常 → 连接失败立即报错
- **修复**: `getElementCenter` 1000 元素上限 + 交互元素优先
- **修复**: `fill` >5 字批量插入（Input.insertText），消除逐字延迟
- **修复**: 日志目录从 `cwd()` 改为 `projectRoot()` 统一
- **修复**: `discover` 非 OK 响应附加响应体错误详情
- **修复**: `isRelative` Linux 路径解析修复
- **修复**: 截图文名自动生成加 4 位随机后缀防碰撞
- **增强**: `fill` 新增 `framework` 模式（native setter + 末尾 3 字逐字触发 React/Vue）
- **增强**: `click` 新增 `touch` 选项 + `expectNavigation` 自动等待
- **增强**: headless 模式首次检测间隔 300ms→100ms
- **增强**: `onclose=1001` 也跳过重连（浏览器正常关闭）
- **增强**: pending/queue reject 加 try-catch 防止抛异常中断
- **增强**: `findProjectRoot` 搜索深度 5→10 层
- **增强**: SKILL.md `## 数据存储` 正式声明 + 安全标注
- **增强**: SKILL.md `## 所需权限` 声明（bash/network/edit/read）
- **增强**: `_meta.json` 添加 `requires` 声明
- **增强**: `config.default.json` 添加 `incognito: false`
- **增强**: active-session 记录 PID
- **增强**: SKILL.md 端口检测命令支持动态端口
- **增强**: all 错误消息统一为英文
- **增强**: Snap/Flatpak + macOS `~/Applications/` + Windows `%LOCALAPPDATA%` 路径覆盖

## v2.0.0 (2026-06-15)

- 初始版本: 零依赖 CDP 浏览器操控
- 原子操作: connect / navigate / click / fill / getText / evaluate / screenshot / wait
- 模块化架构: config → browser → session → primitives 分层
- 跨平台: Windows/Linux/macOS 浏览器自动发现
- 重连机制: 指数退避 + jitter
- CLI: 参数解析 + 会话持久化 + run 命令
