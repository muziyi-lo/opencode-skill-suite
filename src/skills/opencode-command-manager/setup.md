# 设置 — opencode-command-manager

## 前置条件

- OpenCode 项目已初始化（有 `.opencode/commands/` 目录）
- 用户需确认命令名和用途

## 你的角色

帮助用户创建、审查或优化 OpenCode 自定义命令。根据用户意图选择三模式之一。

## 创建流程

```
用户描述需求
   ↓
确认四要素：用途 / 参数 / shell 注入 / 脚本路径
   ↓
从 references/command-format.md 选对应模板
   ↓
替换占位符为实际内容
   ↓
展示给用户确认
   ↓
写入 .opencode/commands/<name>.md
   ↓
告知用户命令名：/<name>
```

## 审查流程

```
用户给出命令名
   ↓
加载 .opencode/commands/<name>.md
   ↓
逐项检查：frontmatter / description ≤15字 / prompt 聚焦 / 参数 / shell注入
   ↓
输出检查报告（通过/警告/错误）
   ↓
如有问题，询问是否进入优化模式修复
```

## 优化流程

```
用户给出命令名或问题描述
   ↓
加载并分析现有命令
   ↓
识别问题：缺少 frontmatter / prompt 太宽 / 参数写死 / 脚本路径错
   ↓
按规则 4 修复
   ↓
展示 diff 给用户确认
   ↓
写入文件
```

## 完成标准

命令操作完成，用户可在 TUI 中用 `/name` 调用。
