# 批量操作模板

## 操作前检查清单

执行批量操作前，确认以下内容：

- [ ] 已列出所有受影响的项目
- [ ] 已读取每个项目的 AGENTS.md（如果存在）
- [ ] 已识别操作风险（ destructive operations 需特别标注）
- [ ] 已获得用户明确确认

## 常见批量操作

### 1. 批量更新依赖

```
影响项目: ProjectA, ProjectB, ProjectC
操作: 更新 package.json 中的 lodash 版本
风险: 可能导致 API 不兼容
确认: 是否继续？
```

### 2. 批量运行测试

```
影响项目: ProjectA, ProjectB
命令: 
  - ProjectA: pytest tests/ (conda: Nodejs)
  - ProjectB: pytest tests/ (conda: Python313)
执行方式: 串行（避免资源竞争）
```

### 3. 批量格式化代码

```
影响项目: 所有包含 .py 文件的项目
命令: black .
风险: 低（仅格式变更）
确认: 是否继续？
```

## 结果汇总模板

| 项目 | 状态 | 输出摘要 | 错误 |
|------|------|----------|------|
| ProjectA | ✅ 成功 | 15 tests passed | - |
| ProjectB | ❌ 失败 | 3 tests failed | AssertionError |
| ProjectC | ⚠️ 警告 | 2 deprecation warnings | - |
