---
uuid: e39b1151-abcd-445c-97a0-4fa37e2ad99c
title: self-improve-reminder 插件设计说明
description: opencode 插件系统下实现用户中断检测、bash 失败提醒和记忆召回的 TS 插件设计与实现
created: 2026-06-19
tags: [plugin, interrupt, self-improve, reminder, opencode, 设计文档]
---

# self-improve-reminder 插件设计说明

> 一句话核心：利用 opencode 多级插件钩子（`experimental.chat.messages.transform` + `tool.execute.after`），在用户 Esc 中断、plan→build 切换、bash 连续失败时，自动向 AI 注入打断提醒和记忆召回提示。

本文基于 opencode 上游源码 `Repositories/opencode/packages/opencode/src/session/prompt.ts`、`message-v2.ts`、`reminders.ts` 及 plugin 实践编写。

---

## 二、架构

### 一句话核心

三个独立检测通道并行运作，任意触发即设置标记，下一条工具输出注入提醒。

### 详细阐述

以下以 `self-improve-reminder.ts` 为例，分析插件如何组合 opencode 的多级钩子实现用户打断检测。

```
检测层
├─ [experimental.chat.messages.transform] 扫描消息文本
│   ├─ "User aborted the command" → 工具 Esc 中止
│   ├─ "plan to build"           → Plan 模式 Esc
│   └─ msg.info.error            → 思考期 Esc（AbortedError）
│
└─ [tool.execute.after] 扫描工具输出
    ├─ metadata.interrupted       → 工具被 Esc 打断

状态层
└─ abortedDetected: bool ← 任意检测通道设置
└─ consecutiveFailures: int ← bash 连续失败计数

提醒层
└─ [tool.execute.after] 消耗状态
    ├─ abortedDetected → INTERRUPT_REMINDER + recall
    ├─ bash 失败 ×1    → ERROR_REMINDER
    └─ bash 失败 ×2+   → ERROR_REMINDER + RECALL_REMINDER
```

---

## 三、三通道中断检测

### 3.1 工具 Esc 中止 — 字符串匹配

当用户按 Esc 中止正在执行的 bash 工具时，opencode 在工具输出末尾追加：

```xml
<metadata>
User aborted the command
</metadata>
```

检测代码：

```ts
if (text.includes("User aborted the command") || meta?.interrupted === true) {
    abortedDetected = true
}
```

源码依据：`prompt.ts:524`

### 3.2 Plan 模式 Esc — 字符串匹配

当用户按 Esc 触发 plan→build 模式切换时，opencode 在消息中注入：

```
Your operational mode has changed from plan to build
```

检测代码：

```ts
if (joined.includes("plan to build")) {
    abortedDetected = true
}
```

源码依据：`reminders.ts`

### 3.3 思考期 Esc — message 对象 error 状态

当用户按 Esc 中止 AI 思考时，opencode 将 assistant 消息标记为 `AbortedError`（`prompt.ts:1258`）。该消息随后被 `message-v2.ts:266` 过滤（`continue`），不会出现在模型文本上下文中。但 `experimental.chat.messages.transform` 钩子在 `prompt.ts:1325` 触发，早于过滤（`message-v2.ts:1331`），因此可以读取到原始 error 状态。

检测代码：

```ts
// 遍历 hook 收到的消息列表（过滤前）
for (const msg of output.messages) {
    if (msg.info?.role === "assistant" && msg.info?.error) {
        abortedDetected = true
    }
}
```

| Esc 时刻 | 可见信号 | 钩子 | 检测方式 |
|----------|----------|------|----------|
| 工具执行中 | `<metadata>User aborted the command</metadata>` | `tool.execute.after` | 字符串匹配 |
| Plan 模式 | `<system-reminder>plan to build</system-reminder>` | `experimental.chat.messages.transform` | 字符串匹配 |
| 思考期 | `msg.info.error` (AbortedError) | `experimental.chat.messages.transform` | 对象 error 检查 |

---

## 四、Bash 失败提醒

### 4.1 频率控制

| 参数 | 值 | 说明 |
|------|-----|------|
| `MIN_INTERVAL_MS` | 60s | 仅第 1 次失败受频率控制 |
| `RECALL_THRESHOLD` | 2 | 第 2+ 次穿透限流，追加 recall |

### 4.2 计数重置

```ts
if (input.tool !== "bash")     → consecutiveFailures = 0  // 其他工具调用
if (exitCode === 0)            → consecutiveFailures = 0  // 成功执行
```

只有 bash 工具的非零退出才递增计数。

### 4.3 文案层级

| 次数 | 输出 |
|------|------|
| 第 1 次失败 | `⚠️ 请停下来检查...执行 /session-learn` |
| 第 2+ 次失败 | 上条 + `💡 先查已有经验...recall --task...` |

---

## 五、提醒注入位置选择

对以下几种注入位置的权衡分析：

| 位置 | 可靠性 | AI 可见性 |
|------|:---:|:---:|
| `tool.execute.after` 追加输出 | ✅ 工具级 hook | 本次工具输出尾部 |
| `experimental.chat.system.transform` | ✅ 每轮执行 | System Prompt |
| `experimental.chat.messages.transform` 注入文本 | ✅ 消息级 | 消息正文 |

选择 `tool.execute.after` 的理由：直接附加在工具输出尾部，AI 在最相关的上下文中看到提醒，不需要修改 System Prompt 或消息流。

---

## 六、文件位置

| 文件 | 说明 |
|------|------|
| `.opencode/plugins/self-improve-reminder.ts` | 部署副本（运行时加载） |
| `.opencode/skills/opencode-self-improve/plugins/self-improve-reminder.ts` | 源文件（发布同步） |
