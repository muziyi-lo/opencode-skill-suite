# Setup — Skill Installer

## 前置条件

- **Node.js 18+**（opencode 依赖的运行时，必然存在）
- 用户已下载好 zip 包
- 写入权限：项目配置需要 `.opencode/skills/` 写入权限，全局配置需要对应平台路径的写入权限

## 环境说明

所有操作通过 `scripts/install.mjs` 完成。它既可作 Node.js 模块 `import`，也可作 CLI 直接执行：

```js
import { testSkillSource, getSkillName } from './scripts/install.mjs';
```

```bash
node scripts/install.mjs test-skill-source --path <path>
```

## 平台路径对照

| 用途 | 路径 |
|------|------|
| 项目技能目录 | `.opencode/skills/` |
| 全局技能目录 | `~/.config/opencode/skills/` |
| 项目配置 | `.opencode/opencode.json` |
| 全局配置 | `~/.config/opencode/opencode.jsonc` |
| 临时目录 | `.opencode/.tmp/` |

---

## 命令参考

### 解压 zip 到项目临时目录

```js
import { execSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('.opencode/.tmp', { recursive: true });

// 解压
execSync('7z x path/to/skills.zip -o.opencode/.tmp -y');
// 或
execSync('tar xf path/to/skills.zip -C .opencode/.tmp');
```

---

### 检测 zip 结构

```js
import { testSkillSource } from './scripts/install.mjs';

const result = testSkillSource('.opencode/.tmp');
// → { isFlat, skillDirs, hasAgents, hasCommands, hasScripts }
```

---

### 读取 _meta.json 获取 slug

```js
import fs from 'node:fs';
const meta = JSON.parse(fs.readFileSync('.opencode/.tmp/_meta.json', 'utf-8'));
const slug = meta.slug;
```

---

### 从文件名裁剪版本号

```js
let clean = 'memory-tiering-1.0.0'.replace(/-v?\d+\.\d+\.\d+$/, '');
// → "memory-tiering"

let clean2 = 'skills-aiskillstore.raindrop-io-master-382970d'
  .replace(/-master-[a-f0-9]+$/, '');
// → "skills-aiskillstore.raindrop-io"
```

---

### 命名规范化（小写 + 空格处理 + 格式校验）

```js
const normalized = 'Project Manager'.toLowerCase().replace(/\s+/g, '-');
// → "project-manager"

/^[a-z0-9]+(-[a-z0-9]+)*$/.test(normalized);
```

---

### 读取 SKILL.md 中的名称（支持无 frontmatter 回退到 H1）

```js
import fs from 'node:fs';

const lines = fs.readFileSync('SKILL.md', 'utf-8').split('\n').slice(0, 20);

// 优先 frontmatter name:
let nameLine = lines.find(l => l.startsWith('name:'));
let name = nameLine ? nameLine.split(':').slice(1).join(':').trim() : null;

// 回退到 H1 标题
if (!name) {
  const h1 = lines.find(l => /^#\s+\S/.test(l));
  name = h1 ? h1.replace(/^#\s+/, '').trim() : null;
}

// 更新 name（仅在 frontmatter 存在时修改文件）
const newName = name.toLowerCase().replace(/\s+/g, '-');
if (nameLine) {
  const content = fs.readFileSync('SKILL.md', 'utf-8');
  fs.writeFileSync('SKILL.md', content.replace(/^name: .*/m, `name: ${newName}`));
}
// 无 frontmatter 不修改文件
```

---

### 重命名目录

```js
import fs from 'node:fs';
fs.renameSync('old-name', 'new-name');
```

---

### 复制目录

```js
import fs from 'node:fs';
fs.cpSync('source', 'target', { recursive: true, force: true });
```

---

### 复制命令文件

```js
import fs from 'node:fs';
import path from 'node:path';

const cmdFiles = fs.readdirSync('source/commands').filter(f => f.endsWith('.md'));
const cmdTarget = location === 'project'
  ? '.opencode/commands'
  : path.join(os.homedir(), '.config', 'opencode', 'commands');

fs.mkdirSync(cmdTarget, { recursive: true });

for (const file of cmdFiles) {
  const dest = path.join(cmdTarget, file);
  if (fs.existsSync(dest)) {
    // 询问 AI 是否覆盖（由 AI 交互，脚本不阻塞）
    console.warn(`命令已存在: ${file}`);
  }
  fs.copyFileSync(path.join('source/commands', file), dest);
}
```

---

### 修改或创建 opencode.json / opencode.jsonc

```js
import { updateOpencodeConfig } from './scripts/install.mjs';

// 安装
updateOpencodeConfig('my-skill', 'project');

// 卸载
updateOpencodeConfig('my-skill', 'project', true);
```

---

### 读取版本（安装版 vs 新版）

```js
import { getSkillVersion, compareSkillVersion } from './scripts/install.mjs';

const installedVersion = getSkillVersion('.opencode/skills/<name>/_meta.json');
const newVersion = getSkillVersion('.opencode/.tmp/_meta.json');

const result = compareSkillVersion(installedVersion, newVersion);
const labels = {
  upgrade:   `⬆ 升级: v${installedVersion} → v${newVersion}`,
  downgrade: `⬇ 降级: v${installedVersion} → v${newVersion}`,
  equal:     `🔄 重装: v${newVersion}（相同版本）`,
  unknown:   '📦 覆盖: 无法对比版本',
};
console.log(labels[result] ?? '📦 覆盖');
```

---

### 清理临时目录

```js
import { clearTempDirectory } from './scripts/install.mjs';
clearTempDirectory();
```

---

### 列出已安装技能

```js
import { getInstalledSkills } from './scripts/install.mjs';

console.log('项目:', getInstalledSkills('project'));
console.log('全局:', getInstalledSkills('global'));
```

---

### 卸载技能（目录 + opencode.json / opencode.jsonc 清理）

```js
import { removeSkillDirectory, updateOpencodeConfig } from './scripts/install.mjs';

const name = 'memory-tiering';

// 删除目录
removeSkillDirectory(name, 'project');
removeSkillDirectory(name, 'global');

// 清理配置
updateOpencodeConfig(name, 'project', true);
updateOpencodeConfig(name, 'global', true);
```

---

## 命名规范化规则

| 原始名称 | 处理后 | 说明 |
|----------|--------|------|
| `memory-tiering-1.0.0` | `memory-tiering` | 移除尾部 `-\d+\.\d+\.\d+` |
| `my-skill-v2.3.4` | `my-skill` | 移除尾部 `-v\d+\.\d+\.\d+` |
| `skill-name-beta` | `skill-name-beta` | 不匹配版本号模式 |
| `a-b-c-0.1.0` | `a-b-c` | 移除尾部版本号 |
| `Project Manager` | `project-manager` | 小写 + 空格替换为连字符 |
| `skills-aiskillstore.raindrop-io-master-382970d` | `raindrop-io` | 裁剪 hash 后缀 → 取最后一段 `.` 分隔 |
| `github.com-user-repo-1.0.0` | `user-repo` | 裁剪域名前缀 + 版本号 |

---

## 常见问题 (FAQ)

### 安装后技能在哪里？

项目安装 → `.opencode/skills/<技能名>/`，全局安装 → `~/.config/opencode/skills/<技能名>/`。

### 安装后 opencode 中不显示？

检查 `.opencode/opencode.json`（项目）或 `~/.config/opencode/opencode.jsonc`（全局）中 `skills.<技能名>` 是否为 `"allow"`。如果缺失，运行 `updateOpencodeConfig(skillName, scope)` 自动补全。

### 项目安装和全局安装有什么区别？

| | 项目安装 | 全局安装 |
|--|---------|---------|
| 生效范围 | 仅当前项目 | 所有项目 |
| 配置位置 | `.opencode/opencode.json` | `~/.config/opencode/opencode.jsonc` |
| 技能位置 | `.opencode/skills/` | `~/.config/opencode/skills/` |
| 覆盖优先级 | 高（项目级覆盖全局） | 低 |
| 适用场景 | 项目专用技能 | 通用工具型技能 |

### 安装失败怎么办？

查看 §7c 安装失败分级恢复表，根据失败步骤选择对应恢复操作：

| 失败场景 | 处理方式 |
|---------|---------|
| 解压失败 | 检查 zip 完整性 → 自动重试一次 → 建议重新下载 |
| 结构检测失败 | 检查源路径是否为合法技能包 → 可手动指定 |
| 复制失败 | 检查磁盘空间 + 路径可写性 |
| 配置写失败 | 检查文件权限 → 输出手动配置指引 |

### 如何确认安装成功？

```bash
node .opencode/skills/opencode-skill-installer/scripts/install.mjs verify-install --name <技能名> --scope <project|global>
```

输出 `{ "pass": true, ... }` 即安装正确。

### 如何更新已安装的技能？

重新运行安装流程，传入新版 zip 或目录。安装器会自动检测版本差异，展示升级/降级/重装选项。

### 卸载后配置残留怎么办？

`updateOpencodeConfig(skillName, scope, true)` 会清理 `opencode.json[c]` 中的对应条目。

---

## 验证

### 检查命名合法性

```js
/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);
```

### 检查文件完整性

```js
import fs from 'node:fs';

const name = 'my-skill';
const base = `.opencode/skills/${name}`;
const checks = [
  fs.existsSync(`${base}/SKILL.md`),
  !fs.existsSync(`${base}/_meta.json`) || !!JSON.parse(fs.readFileSync(`${base}/_meta.json`, 'utf-8')),
];
console.log(checks.every(Boolean));
```
