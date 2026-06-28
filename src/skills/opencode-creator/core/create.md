## 创建模式

### 类型判定（创建前置）

先区分创建目标是技能还是 agent，两类流程不同：

- 用户说"创建技能/skill/能力" → **技能创建**
- 用户说"创建 agent/子代理/子进程" → **Agent 创建**
- 模糊时说"创建" → 询问：是技能（可复用指令集）还是 agent（受限工具的子进程）？

### 阶段0：认知对齐（创建前置）

编码前先拉齐认知。此阶段目标是在动手前消除需求理解偏差，而非直接产出：

1. **追问需求背景** — 为什么需要这个技能/agent？解决什么场景？用户画像？
2. **确认边界** — 哪些事情是这个技能/agent**不**该做的？集成到哪个现有技能链？
3. **风险预判** — 哪些点最容易翻车？权限、数据流、跨技能依赖？
4. **用户确认后再继续** — 总结理解，用户说"对"才进入步骤 1

引用：LRN-20260615-014 cognitive-alignment-before-coding

### 技能创建步骤

1. 确认技能类型 → 选 `references/patterns.md` 中的对应模式
2. 写出描述（符合 patterns.md 公式，中文 30-50 字或英文 15-25 词）
3. 构建 SKILL.md（30-50 行，含元数据 + 何时使用 + 核心规则 + 反馈）。版本号初始为 `0.1.0`（未经使用验证的技能不应标记为正式版），遵循 semver 递增
3.1 **（可选）Sprint Contract — 验收标准协定** — 仅复杂/多步骤技能建议使用。在开始编码前，定义"done"的显式验收标准：
    - 输出 `sprint_contract.md`，包含：交付物清单、每个交付物的通过/失败验收条件、硬阈值（几项通过才算完成）
    - 示例：`Sprint 1: 文档采集 → 验收: (1) dedup 去重输出正确 (2) ingest 写入wikivault (3) update-index 生成索引 — 全部通过才算完成`
    - TDD 用例（步骤 3.5）是技术性测试（开发者视角），Sprint Contract 是面向用户的验收协定（需求视角），两者互补
3.5 **为核心行为编写 TDD 测试用例并运行通过** — 测试即活文档，AI 运行测试时自动理解原有逻辑，幻觉率远低于纯文档。每个用例包含场景描述注释，定义可验证行为契约。纯文档存在过时、歧义、上下文压缩丢失风险（LRN-20260615-013）。编写后**必须运行测试**，修复所有失败用例后才算完成
3.6 **外部依赖声明规范** — 依赖管理工具（conda/pip/npm）可用于版本控制，但有限制：
   - ✅ conda env 通过名称声明（如 `conda env name: Python313`），不可硬编码路径
   - ✅ pip/npm 包通过 `package.json` / `requirements.txt` 声明
   - ✗ 禁止硬编码绝对路径（`C:\Software\...`、`D:\projects\...`）
   - ✗ 禁止将独立项目目录声明为依赖（无法跨设备复现且 AI 无法验证）
   - 外部工具必须是 installable 的包，不可为项目目录
4. 添加必要辅助文件（setup.md / CHANGELOG.md / commands/ / scripts/ / references/）。**每个技能必须维护 `CHANGELOG.md`**，记录版本变更历史——每次修改技能文件后同步更新，作为发布稳定性判断依据。如需斜杠命令，创建 `commands/`（见 `references/patterns.md` §模式5）。若脚本有 npm 依赖，在 `scripts/` 下创建 `package.json` 声明依赖列表，供 installer 步骤 ⑪ 自动识别安装。**所有测试/临时文件输出到 `.opencode/.tmp/`**，不使用系统临时目录（`$env:TEMP` / `/tmp`），避免权限弹窗和残留
5. 运行 `scripts/validate-skill.mjs` 自动化校验，修复 error 和 warning 级别问题（**不手动数任何东西、不做脚本已经做的事，脚本输出直接当依据**）
6. 核对 `references/checklists.md` 确保质量（只看脚本覆盖不到的设计、安全类条目）
7. **无需注册** — 见 `references/checklists.md`「本技能是项目工具链/自身增强，还是为外部构建？」条目。`.opencode/skills/` 下的技能由运行时自动发现，默认 `*:*:allow` 已覆盖所有权限，**无需显式写入 `opencode.json`**。仅在需禁用某技能时添加 `deny` 条目
8. **主动触发审查** — 完成创建后询问用户是否对新技能执行审查。用户同意则转入审查模式（§3），拒绝则结束
9. **引导下一步** — 审查完成后，根据技能所处的生命周期阶段引导用户使用对应技能：打包分发 → `opencode-skill-packager`；安装部署 → `opencode-skill-installer`

### Agent 创建步骤

1. **确认 agent 用途** — 需要限制哪些工具？是否需要独立于主模型的推理？是否低温高确定性？见 `references/agent-format.md` §何时用 Agent
2. 写出 `description`（一句中文描述，末尾含关键行为约束，如"首次响应必须输出模式声明"）
3. **模型选择** — 询问用户是否指定模型。默认**沿用主模型**（不设 `model` 字段），以下情况建议指定：
   - 统计/扫描/格式化类任务 → 可选便宜快模型（如 `deepseek/deepseek-v4-flash`），降成本
   - 推理/审查/分析类任务 → 可选高精度模型（如 `deepseek/deepseek-v4-pro`），保质量
   - 视觉/多模态任务 → 必须指定支持图片的模型（如 `alibaba-cn/qwen3.6-plus`）
   - 格式：`providerID/modelID`（不设 provider 的话，用模型字段内的 provider）
4. **权限分类决策** — 根据 agent 用途选择三分类之一（纯只读 / 分析+输出 / 全功能），参考 `references/checklists.md` §Agent 权限 的分类表。决策驱动后续模板选择：只读选只读模板，分析+输出选分析+输出模板，全功能选全功能模板。
5. 配置权限（`permission` 白名单，最小原则）。根据前一步的分类决策选取 `references/agent-format.md` 中的对应推荐模板
6. 编写 Prompt 体 — 强制规则放顶部，描述性内容放后。参考 `references/agent-format.md` §Prompt 结构建议。若为分析+输出 agent，必须包含写入范围限定（见 `references/agent-format.md` §约束要求）
7. 写文件到 `.opencode/agents/<name>.md`（单文件结构，无需 `setup.md` / `CHANGELOG.md` / `_meta.json`）
8. 核对 `references/checklists.md` 中 Agent 相关条目（质量和安全检查）
9. **主动触发审查** — 完成创建后询问用户是否审查。用户同意则转入审查模式
10. **提示重启** — agent 文件修改后**不热重载**，须告知用户重启 opencode 会话生效
