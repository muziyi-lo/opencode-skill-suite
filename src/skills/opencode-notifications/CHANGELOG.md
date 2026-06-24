# Changelog — opencode-notifications

## v0.1.1 (2026-06-24)

- **新增**: `info` notification kind — 纯文本无 emoji 无时间戳，支持任意文本显示
- **新增**: 空数组 `[]` 清除所有通知，无需重启
- **修复**: `requestRender()` 不触发 slot 重渲染 → 改用 SolidJS `createSignal` 驱动渲染
- **修复**: 事件属性路径 `event.properties.sessionID` 修正
- **修复**: 添加 `seenEvents` 去重，防止重复通知

## v0.1.0 (2026-06-24)

- 初始创建：TUI 右侧通知面板
- 架构：文件 IPC + 轮询 + SolidJS createSignal
- 支持 kind: completed / error / question / permission / running
