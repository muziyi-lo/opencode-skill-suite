# orchestration-patterns — 使用说明

## 作用

本技能不是运行时工具，是**参考库**。主代理接收复杂任务后，阅读本技能了解如何将任务拆分为子任务、用并行或串行模式编排子代理。

## 典型流程

1. 主代理收到复杂任务
2. 判断子任务间依赖关系 → 选模式（parallel / serial）
3. 调用 `skill("orchestration-patterns")` 加载本技能
4. 读取 `references/<mode>.md` 中的契约定义
5. 按契约执行编排

## 常见问题

**Q: 技能目录名和 slug 为什么不同？**
已统一，目录名和 slug 均为 `orchestration-patterns`。

**Q: 能组合使用 parallel 和 serial 吗？**
能。先 parallel 后 serial 时，用 SKILL.md 中的桥接规则做字段映射。

**Q: 子代理不按 JSON 格式输出怎么办？**
人工提取关键信息后填入对应字段，在报告中标注"原始输出非 JSON"。

**Q: 没有 `task` 权限怎么编排？**
降级为手动串行依次调子代理，在报告中标注"无 task 权限"。

## 新增编排模式

在 `references/` 下新建 `.md` 文件，遵循现有格式：
- 契约定义（input_schema / output_schema / artifact 格式）
- 流程（分阶段描述）
- 失败处理规则
