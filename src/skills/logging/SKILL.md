---
name: logging
slug: logging
version: 1.1.0
description: 统一跨项目日志的位置、格式、级别和轮转策略，确保所有项目具备一致的启动/配置/操作/异常/退出可观测性。
---

## 何时使用

- 为新项目添加日志系统时
- 审查代码发现日志格式不统一时
- 排查线上问题需要补全日志时

## 核心规则

### 1. 按场景选择日志位置

| 场景 | 位置 |
|------|------|
| **开发**（Agent 工作） | `.opencode/loggers/{ProjectName}.log`，目录不存在则自动创建 |
| **生产** 桌面 GUI | `{exe}.log`（exe 同目录） |
| **生产** Web 服务 | `logs/` 目录 |
| **生产** CLI 工具 | stderr，可选文件 |

### 2. 统一级别与格式

格式：`[YYYY-MM-DD HH:mm:ss] [级别] [来源] 消息`

级别：`DEBUG` / `INFO` / `WARN` / `ERROR`，生产默认 `INFO+`

编码：UTF-8

### 3. 必须记录 5 类事件

启动（版本+时间+配置）→ 配置加载（来源+结果+异常降级）→ 关键操作（动作+参数+结果）→ 异常（类型+错误码+上下文）→ 退出（正常/异常+时长）

### 4. 禁止与约束

- ❌ 不记录密码、Token、密钥、PII
- ❌ 高频操作用 DEBUG 级别
- ✅ 长时间运行需日志轮转

### 5. 推荐方案速查

| 语言 | 方案 |
|------|------|
| C++ Win32 | `AppendFileW` / spdlog |
| Python | `logging` + `RotatingFileHandler` |
| JS/TS | `winston` / `pino` |
| Rust | `log` + `env_logger` / `tracing` |
| Shell | `echo [...] >> app.log` |

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 开发日志路径遗漏 | 同目录写入混淆项目日志 | 统一写入 `.opencode/loggers/` |
| 格式化不规范 | 日志不可搜索 | 严格 `[时间] [级别] [来源] 消息` |
| 敏感信息暴露 | 记录密码/Token | 规则 4 明确禁止字段 |

## 反馈

在项目仓库提交 Issue 或 PR。
