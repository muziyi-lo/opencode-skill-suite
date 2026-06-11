# 命令速查

| 操作 | 函数 | CLI |
|------|------|-----|
| 检测源结构（zip/flat/multi/agent/命令/scripts） | `testSkillSource(path)` | `test-skill-source --path <p>` |
| 提取并规范技能名 | `getSkillName(sourceDir, zipName, frontmatterName)` | `get-skill-name --dir <d>` |
| 读取版本 | `getSkillVersion(metaPath)` | `get-skill-version --path <p>` |
| 版本对比 | `compareSkillVersion(v1, v2)` | `compare-version --v1 <a> --v2 <b>` |
| 复制技能到目标 | `copySkillToTarget(sourcePath, targetBase, skillName)` | — |
| 部署命令文件 | `deployCommandFiles(sourceCommandsDir, scope)` | — |
| 清理已部署命令 | `removeDeployedCommands(commandNames, scope)` | — |
| 更新 opencode.json[c]（自动清理无效条目） | `updateOpencodeConfig(skillName, scope, remove?)` | — |
| 卸载技能目录 | `removeSkillDirectory(skillName, scope)` | — |
| 列出已安装技能 | `getInstalledSkills(scope)` | `get-installed --scope <s>` |
| 清理临时目录 | `clearTempDirectory()` | `clear-temp` |
| 验证源包完整性（§7a） | `verifyIntegrity(sourceDir)` | `verify-integrity --path <dir>` |
| 验证安装结果（§7b） | `verifyInstall(skillName, scope)` | `verify-install --name <n> --scope <s>` |

> 加载：`import { testSkillSource, verifyIntegrity } from './scripts/install.mjs'`
>
> CLI：`node scripts/install.mjs <command> [options]`
