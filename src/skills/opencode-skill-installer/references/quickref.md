# 命令速查

| 操作 | 函数 | CLI |
|------|------|-----|
| 检测源结构（zip/flat/multi/agent/命令/scripts） | `testSkillSource(path)` | `test-skill-source --path <p>` |
| 提取并规范技能名 | `getSkillName(sourceDir, zipName, frontmatterName)` | `get-skill-name --dir <d>` |
| 读取版本 | `getSkillVersion(metaPath)` | `get-skill-version --path <p>` |
| 版本对比 | `compareSkillVersion(v1, v2)` | `compare-version --v1 <a> --v2 <b>` |
| 复制技能到目标 | `copySkillToTarget(sourcePath, targetBase, skillName, force?)` | `copy-skill --source <p> --name <n> [--scope <s>]` |
| 部署命令文件 | `deployCommandFiles(sourceCommandsDir, scope, force?)` | `deploy-commands --source <p> --scope <s> [--force]` |
| 清理已部署命令 | `removeDeployedCommands(commandNames, scope)` | — |
| 部署插件文件 | `deployPluginFiles(sourcePluginsDir, force?)` | `deploy-plugins --source <p> [--force]` |
| 清理已部署插件 | `removeDeployedPlugins(pluginNames)` | — |
| 快照技能某部署类型文件列表 | `getDeployedFiles(skillDir, type)` | `get-deployed-files --dir <d> --type <t>` |
| 完整 sync（清理残留+部署新版） | `syncDeployedFiles(oldFiles, newTypeDir, type, scope, force?)` | `sync-deployed --old-files <json> --source <p> --type <t> [--scope <s>] [--force]` |
| 更新 opencode.json[c]（仅清理无效格式） | `updateOpencodeConfig(skillName, scope, remove?)` | `update-config --name <n> --scope <s> [--remove]` |
| 卸载技能目录 | `removeSkillDirectory(skillName, scope)` | — |
| 列出已安装技能 | `getInstalledSkills(scope)` | `get-installed --scope <s>` |
| 清理 config 中 stale 条目 | `cleanStaleConfigEntries(scope)` | `clean-stale --scope <s>` |
| 清理临时目录 | `clearTempDirectory()` | `clear-temp` |
| 验证源包完整性（§7a） | `verifyIntegrity(sourceDir)` | `verify-integrity --path <dir>` |
| 验证安装结果（§7b） | `verifyInstall(skillName, scope)` | `verify-install --name <n> --scope <s>` |

> 加载：`import { testSkillSource, verifyIntegrity, getDeployedFiles, syncDeployedFiles, setTargetRoot } from './scripts/install.mjs'`
>
> CLI：`node scripts/install.mjs <command> [options] [--target <path>]`
>
> `--target <path>`：指定目标项目根目录（默认 CWD）。自举安装（从 Factory 向新项目安装安装器自身）时使用，避免 CWD 混淆。所有 `.opencode/` 路径操作将基于此目录。
