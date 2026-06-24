# opencode-notifications 设置指南

## 安装

```powershell
# 1. 创建插件目录
New-Item -ItemType Directory -Path ".opencode/plugins/opencode-notifications" -Force

# 2. 复制插件文件
Copy-Item -Path ".opencode/skills/opencode-notifications/plugin/*" -Destination ".opencode/plugins/opencode-notifications/" -Recurse

# 3. 注册到 tui.json
# 手动添加或让 AI 更新 tui.json 的 plugin 数组：
# "plugin": [..., [".opencode/plugins/opencode-notifications/entry.ts", { "label": "notifications" }]]
```

## 验证

1. 重启 opencode TUI
2. 右侧面板出现 "Notifications" 带边框的区块
3. 有会话事件时自动出现通知条目

## FAQ

### 插件不显示怎么办？
检查 (1) tui.json 的 plugin 数组是否正确配置，(2) `.opencode/plugins/opencode-notifications/entry.ts` 文件存在，(3) 重启了 TUI。

### 通知栏和 omo 的侧边栏冲突吗？
不冲突。本插件注册 `order: 950`，omo 注册 `order: 900`，两者在 `sidebar_content` slot 中按顺序并列显示。

### 会收到重复通知吗？
不会。插件内部用 `Set` 对事件 ID 去重，同一事件只产生一条通知。

### 通知会累积太多吗？
最多保留 20 条（`MAX_NOTIFICATIONS`），超出后自动丢弃最旧的。
