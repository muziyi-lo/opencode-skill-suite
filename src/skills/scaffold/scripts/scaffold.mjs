import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error('用法: node scripts/scaffold.mjs <target-path>');
    console.error('   target-path  新项目目录路径');
    process.exit(1);
  }

  const target = path.resolve(args[0]);
  const skillsRoot = path.resolve(args[1] || '.opencode/skills');

  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    console.error(`❌ ${target} 非空目录`);
    process.exit(1);
  }

  const steps = [
    () => { fs.mkdirSync(target, { recursive: true }); },
    () => { execSync(`git init "${target}"`, { stdio: 'pipe' }); },
    () => { writeFile(target, 'opencode.json', JSON.stringify({
      skills: {
        'opencode-skill-installer': 'allow',
        'self-improve': 'allow'
      }
    }, null, 2) + '\n'); },
    () => { writeFile(target, 'AGENTS.md', agentsMd()); },
    () => {
      mkdirp(target, '.opencode/commands');
      mkdirp(target, '.opencode/learnings');
      mkdirp(target, '.opencode/skills');
    },
    () => { writeFile(target, '.opencode/learnings/LEARNINGS.md', '# LEARNINGS\n'); },
    () => { writeFile(target, '.opencode/learnings/ERRORS.md', '# ERRORS\n'); },
    () => { writeFile(target, '.opencode/commands/session-start.md', sessionStartMd()); },
    () => { writeFile(target, '.opencode/commands/session-learn.md', sessionLearnMd()); },
    () => { writeFile(target, '.opencode/commands/session-end.md', sessionEndMd()); },
    () => { copyDir(path.join(skillsRoot, 'opencode-skill-installer'), path.join(target, '.opencode/skills/opencode-skill-installer')); },
    () => { copyDir(path.join(skillsRoot, 'self-improve'), path.join(target, '.opencode/skills/self-improve')); },
  ];

  console.log(`🏗️  搭建 ${path.basename(target)} ...`);
  for (const step of steps) step();
  console.log(`✅ scaffold 完成：${target}`);
  console.log(`\n下一步（进入目录后）：`);
  console.log(`1. 说 "/session-start" → 初始化工作区，加载技能`);
  console.log(`2. 说 "安装 xx 技能"   → 通过安装器装更多能力`);
}

// ── File helpers ──

function writeFile(base, rel, content) {
  const full = path.join(base, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf-8');
  console.log(`  📄 ${rel}`);
}

function mkdirp(base, rel) {
  fs.mkdirSync(path.join(base, rel), { recursive: true });
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.error(`  ⚠️  ${path.relative(process.cwd(), src)} 不存在，跳过`);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const name = path.basename(src);
  if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
  console.log(`  📁 ${name}/`);
}

// ── Templates ──

function agentsMd() {
  return [
    '## 项目概要',
    '',
    '- **性质**：<!-- TODO: 项目类型 -->',
    '- **分类**：<!-- TODO: 分类 -->',
    '- **活跃度**：活跃',
    '',
    '## 环境与命令',
    '',
    '### 目录结构',
    '',
    '| 路径 | 说明 |',
    '|------|------|',
    '| `.opencode/skills/` | 已安装技能 |',
    '| `.opencode/commands/` | 命令定义 |',
    '| `.opencode/learnings/` | 知识管理 |',
    '',
    '## 自我改进',
    '',
    '规则是被动文本，命令是主动门禁。AGENTS.md 只保留不可命令化的核心约束，复杂流程由 `/session-*` 命令驱动。',
    '',
    '### 命令索引',
    '',
    '| 命令 | 触发时机 | 职责 |',
    '|------|---------|------|',
    '| `/session-start` | 新会话 | 加载技能，检查状态 |',
    '| `/session-learn` | 值得记录时 | 写 LEARNINGS |',
    '| `/session-end` | 会话结束 | 回顾补记，git commit |',
    '',
    '### 核心约束',
    '',
    '| 约束 | 规则 |',
    '|------|------|',
    '| **去重** | 写前 grep `Pattern-Key`，命中则递增 `Recurrence-Count` |',
    '| **Scope 分类** | project-specific / cross-project / opencode-self |',
    '| **修复优先于新增** | 遇错先审已有表述 |',
    '| **文档参照** | 先读后写 → 逐行对照 → 偏离即停 |',
    '',
    '## 日志',
    '',
    '日志遵循统一规范，详见 .opencode/skills/self-improve/SKILL.md。',
    '',
  ].join('\n');
}

function sessionStartMd() {
  return [
    '---',
    'description: 初始化当前工作区，加载技能，确认状态',
    '---',
    '',
    '开始新会话。执行以下步骤：',
    '',
    '1. 检查 `.opencode/learnings/session-state.json`（如有），恢复上次上下文',
    '2. 扫描 `.opencode/skills/`，加载可用技能',
    '3. 检查 `AGENTS.md`，了解项目规则与约束',
    '4. 汇报 workspace 结构 + 就绪状态',
  ].join('\n');
}

function sessionLearnMd() {
  return [
    '---',
    'description: 记录 learning 到 LEARNINGS.md，含去重/Scope/晋升/归档',
    '---',
    '',
    '回顾当前会话，把值得记录的 learnings 写入 LEARNINGS.md。',
    '',
    '步骤：',
    '1. 写前 grep `Pattern-Key` — 命中则递增 `Recurrence-Count`（不另起条目），未命中则新建',
    '2. 标注 `Scope`（project-specific / cross-project / opencode-self）',
    '3. 如 Recurrence ≥ 2 或 Priority=high → 晋升到 AGENTS.md 关键踩坑表',
    '4. 如 Recurrence ≥ 3 → 设计自动化预防（lint/guard/test）',
    '5. 检查 LEARNINGS.md 是否超 25 条 → 触发归档到 ARCHIVED_LEARNINGS.md',
    '',
    '完成后汇报写入结果。',
  ].join('\n');
}

function sessionEndMd() {
  return [
    '---',
    'description: 结束会话，回顾补记 learnings，git commit',
    '---',
    '',
    '会话即将结束。回顾本次会话全程，把尚未记录的 learnings 补记到 LEARNINGS.md。完成后 git commit 当前改动，告知 commit hash。',
  ].join('\n');
}

main();
