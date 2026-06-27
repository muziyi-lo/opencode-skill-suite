# 模式 — 技能构建者/创建者

适用于不同技能类型的常见模式。

## 模式1：基于记忆的技能

能够学习并适应用户偏好的技能。

```
skill/
├── SKILL.md           # 指令 + 记忆参考
├── setup.md           # 集成流程
├── scripts/           # 辅助脚本（Node.js/Python/Shell）
├── references/memory-template.md # 记忆结构
└── [domain].md        # 领域详情
```

**关键要素：**
- 带状态追踪的记忆结构
- 何时更新记忆的规则
- 与用户主记忆的集成

## 模式2：工具集成技能

封装外部工具或API的技能。

```
skill/
├── SKILL.md           # 工作流 + 命令
├── setup.md           # 安装验证
├── reference.md       # 命令参考
└── scripts/           # 辅助脚本
    └── [tool].sh
```

**关键要素：**
- 外部端点表（必需）
- 安全与隐私部分
- 脚本清单
- 错误处理指南

## 模式3：领域专家技能

提供专业知识的技能。

```
skill/
├── SKILL.md           # 概述 + 规则
├── setup.md           # 极简
├── scripts/           # 辅助脚本（可选）
├── references/memory-template.md # 极简配置
└── references/
    ├── [topic1].md
    └── [topic2].md
```

**关键要素：**
- 渐进式加载参考资料
- 描述中有明确的触发条件
- 核心规则体现专家判断

## 通用原则：脚本化边界

所有技能遵循固定分工模式——**脚本做机械操作，AI 做认知判断**。

| 归脚本 | 归 AI |
|--------|-------|
| 格式编排、ID 生成、文件 IO | 总结提炼、分类决策、优先级判断 |
| 模式匹配、去重检测、计数校验 | 文案撰写、路由决策、边界判断 |
| 一致性校验、归档条件计算 | 晋升内容撰写、AGENTS.md 覆盖判断 |

**判断标准**：任何确定性操作（检测/对比/计数/格式转换/文件写）都优先提取为 `scripts/*.mjs`。AI 保留认知决策权，但执行层必须走脚本。

## 模式4：工作流技能

引导多步骤流程的技能。

```
skill/
├── SKILL.md           # 流程概述
├── setup.md           # 前置条件
├── references/memory-template.md # 进度追踪
├── phases/
│   ├── phase1.md
│   └── phase2.md
└── templates/         # 输出模板
```

**关键要素：**
- 清晰的阶段划分
- 记忆中的进度追踪
- 输出模板

## 模式5：斜杠命令技能

通过 `commands/` 目录提供交互式斜杠命令的技能。

```
skill/
├── SKILL.md           # 指令 + 命令参考表
├── setup.md           # 集成流程
├── commands/          # 斜杠命令文件
│   ├── session-start.md
│   ├── session-learn.md
│   └── session-end.md
├── scripts/           # 辅助脚本
└── references/        # 参考文件
```

**关键要素：**
- 每个命令一个 `.md` 文件，frontmatter 含 `description`
- SKILL.md 用 `` `/command-name` `` 反引号引用命令
- 命令步骤必须引用脚本，不做手动机械操作
- `validate-skill.mjs` 的 CMD-001/CMD-002 自动校验命令完整性

## 模式6：斜杠命令文件格式

命令文件位于 `.opencode/command/<name>.md` 或 `.opencode/commands/<name>.md`。

```markdown
---
description: 部署项目到生产环境
agent: build
model: anthropic/claude-sonnet-4-6
---

执行以下步骤：
1. 运行 `npm run build`
2. 部署到服务器：$ARGUMENTS
3. 验证部署状态
```

### 命令 frontmatter

| 字段 | 必需 | 说明 |
|------|------|------|
| `description` | 否 | 简短描述 |
| `agent` | 否 | 指定执行 agent |
| `model` | 否 | 指定执行模型 |
| `variant` | 否 | 模型变体 |
| `subtask` | 否 | 子任务模式 |

### 参数替换

- `$ARGUMENTS` — 用户输入的全部内容（命令名之后的所有文本）
- `$1`, `$2`, ... — 按空格分割的各个位置参数

> 命令文件正文即为 `template`（执行的 prompt），**不要在 frontmatter 中额外写 `template` 字段。**

## 模式7：插件（`.opencode/plugins/*.ts`）

通过 `@opencode-ai/plugin` 包注册 hook 或自定义工具的插件。

```
.opencode/plugins/
├── my-plugin.ts              # 插件入口（Plugin 工厂函数）
└── ...                       # 辅助模块（可选，import 引用）
```

**关键要素：**
- 使用 `import { type Plugin } from "@opencode-ai/plugin"` 导出 `Plugin` 工厂
- 插件是**函数**（返回 `Hooks` 对象），不是普通对象字面量
- 插件文件自动从 `.opencode/plugins/*.ts` 加载（无需注册到 `opencode.json`）
- `tool.execute.before` 中 `throw Error` 即阻断工具调用
- `tool.execute.after` 可修改 `output.data` 追加提醒/日志

### 完整 Hook 表面

| Hook | 签名 | 说明 |
|------|------|------|
| `event(input)` | `(input: any) => void` | 每个总线事件 |
| `config(cfg)` | `(cfg: any) => void` | 初始化时收到合并后的配置，可 mutate |
| `chat.message(input)` | `(input: any) => void` | 消息层面 |
| `chat.params(input)` | `(input: any) => void` | 请求参数 |
| `chat.headers(input)` | `(input: any) => void` | 请求头 |
| `tool.execute.before(input, output)` | `(input: any, output: any) => void` | 工具执行前，可修改 output.args |
| `tool.execute.after(input, output)` | `(input: any, output: any) => void` | 工具执行后 |
| `tool.definition(input)` | `(input: any) => void` | 工具定义阶段 |
| `command.execute.before(input)` | `(input: any) => void` | 命令执行前 |
| `shell.env(input)` | `(input: any) => void` | 环境变量 |
| `permission.ask(input)` | `(input: any) => void` | 权限询问 |
| `experimental.chat.messages.transform(input)` | `(input: any) => void` | 消息转换 |
| `experimental.chat.system.transform(input)` | `(input: any) => void` | 系统提示转换 |
| `experimental.session.compacting(input)` | `(input: any) => void` | 会话压缩 |
| `experimental.compaction.autocontinue(input)` | `(input: any) => void` | 自动继续 |
| `experimental.text.complete(input)` | `(input: any) => void` | 补全 |

### 特殊对象类型返回值

除了 hook 回调，还可返回以下**对象类型**：

```ts
return {
  tool: {
    my_custom_tool: { ... }   // 注册自定义工具
  },
  auth: { ... },              // 认证配置
  provider: { ... }           // 提供者配置
}
```

**典型用途：**
- 安全门禁（拦截对敏感文件的读取）
- 行为提醒（bash 失败时提示记录错误）
- 自定义工具注册（覆盖或补充内置工具）

## 描述示例

### 好的描述（可复制这些模式）

| 领域 | 描述 |
|--------|-------------|
| PDF | "处理、合并和提取PDF内容，支持页面操作和文本提取。" |
| Git | "管理分支、解决冲突并自动化Git工作流，遵循最佳实践。" |
| Docker | "构建、部署和调试Docker容器，提供Compose模式和故障排查。" |
| API | "使用OpenAPI规范和模拟服务器设计、文档化和测试REST API。" |
| 数据库 | "查询、优化和迁移数据库，包含模式设计和性能调优。" |

### 不好的描述（应避免）

| 不好的描述 | 原因 |
|------------|------|
| "当你需要处理PDF时使用" | 以"当……时使用"开头 |
| "PDF辅助工具。触发条件：pdf、文档、合并" | 多句话，关键词列表 |
| "一份全面的Docker指南——涵盖容器、镜像等内容" | 使用了破折号，含糊的"等" |

### 公式

```
[动词]、[动词]和[动词][技术]，支持[功能]、[功能]和[功能]。
```

15-25个词。一句话。不要使用破折号（—）。不要写"当……时使用"。

质量检查清单和安全检查清单见专用文件：
- `references/checklists.md`