---
name: opencode-notifications
slug: opencode-notifications
version: 0.1.1
description: TUI 右侧通知面板 — 实时显示会话完成/错误/待处理事件。含 TUI 插件，不是纯文本技能。
---

## 何时使用

- 用户需要查看最近的会话通知（完成/错误/待输入）时
- 用户想要安装或配置通知面板时

## 功能

在 TUI 右侧面板（`sidebar_content` slot）添加一个 Notifications 区块，实时显示：

| 图标 | 事件 | 说明 |
|------|------|------|
| ✅ | 会话完成 | session 变为 idle 状态 |
| ❌ | 会话错误 | session 报错 |
| 💬 | 待输入 | session 向用户提问 |
| 🔑 | 待授权 | session 需要权限确认 |

## 安装

### 前置条件

- opencode TUI 模式运行
- tui.json 可写

### 步骤

1. 将 `plugin/` 目录下的文件复制到 `.opencode/plugins/opencode-notifications/`：
   - `entry.ts`
   - `constants.ts`
   - `state-types.ts`
   - `render-view.ts`
   - `element-helpers.ts`

2. 在 `tui.json` 的 `plugin` 数组添加：
   ```json
   [".opencode/plugins/opencode-notifications/entry.tsx", { "label": "notifications" }]
   ```

3. 重启 opencode TUI 使插件生效

### 验证

右侧面板应出现 "Notifications" 标题区块。当有会话完成或报错时，通知条目自动出现。

## 架构

```
外部脚本 / AI → 写文件
  ↓
.opencode/.tmp/notifications.json
  ↓ (插件 poll 2s)
entry.ts → solid.createSignal().setItems() → slot 重渲染 → 右侧面板
```

- **文件 IPC** — 外部进程写 `.opencode/.tmp/notifications.json`，插件每 2s 轮询读取
- **信号渲染** — `solid-js` `createSignal` 驱动 TUI 自动重渲染
- **slot 注册** — `api.slots.register()` 注入 `sidebar_content`（order: 950）
