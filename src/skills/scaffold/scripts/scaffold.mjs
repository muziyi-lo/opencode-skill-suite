import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_ROOT = path.resolve(__dirname, '..', '..'); // .opencode/skills/

function readMeta(skillDir) {
  const p = path.join(skillDir, '_meta.json');
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf-8')); } catch { return null; }
}

function analyzeSkill(skillsRoot, target, name) {
  const src = path.join(skillsRoot, name);
  if (!fs.existsSync(src)) {
    return { name, status: 'skipped', reason: `源技能 ${name} 不存在 (${path.relative(process.cwd(), src)})` };
  }
  if (!fs.statSync(src).isDirectory()) {
    return { name, status: 'skipped', reason: `${name} 不是目录` };
  }
  const srcMeta = readMeta(src);
  const srcVer = srcMeta?.version || '?';
  const dest = path.join(target, '.opencode/skills', name);
  const destMeta = readMeta(dest);
  const destVer = destMeta?.version || '—';
  const isNew = !destMeta;
  return { name, status: 'ok', srcVer, destVer, isNew };
}

function applyUpdate(skillsRoot, target, analysis) {
  const src = path.join(skillsRoot, analysis.name);
  const dest = path.join(target, '.opencode/skills', analysis.name);
  if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
}

function cmdUpdate(args) {
  const isDryRun = args.includes('--dry-run');

  // 过滤标志，只保留路径和可选过滤器
  const cleanArgs = args.filter(a => !a.startsWith('--'));
  if (cleanArgs.length < 1) {
    console.error('用法: node scripts/scaffold.mjs update [--dry-run] <target-path> [filter...]');
    console.error('   update 自动检测目标已安装技能，filter 可选限制更新范围');
    process.exit(1);
  }
  const target = path.resolve(cleanArgs[0]);
  if (!fs.existsSync(target)) { console.error(`❌ ${target} 不存在`); process.exit(1); }

  // ── 结构守卫 ──
  const targetSkillsDir = path.join(target, '.opencode/skills');
  const cfgPath = path.join(target, '.opencode/opencode.json');
  if (!fs.existsSync(targetSkillsDir) || !fs.existsSync(cfgPath)) {
    console.error(`❌ ${target} 不是 scaffold 项目（缺 .opencode/skills/ 或 opencode.json）`);
    process.exit(1);
  }

  // ── 1. 自动检测目标已安装技能 ──
  const filters = cleanArgs.length > 1 ? cleanArgs.slice(1) : [];
  const installed = fs.readdirSync(targetSkillsDir).filter(d => {
    return fs.statSync(path.join(targetSkillsDir, d)).isDirectory();
  });
  const toProcess = filters.length > 0
    ? installed.filter(d => filters.includes(d))
    : installed;

  // ── 2. 分析：只处理目标中已有的技能 ──
  const results = [];
  const analysis = toProcess.map(name => analyzeSkill(SKILLS_ROOT, target, name));
  const valid = analysis.filter(r => r.status === 'ok');
  const updateSkills = valid.filter(r => !r.isNew);
  const notInFactory = valid.filter(r => r.isNew); // 已装但不是 Factory 源技能

  // ── 3. 干跑模式 ──
  if (isDryRun) {
    for (const a of updateSkills) results.push({ name: a.name, status: 'update-ready', srcVer: a.srcVer, destVer: a.destVer });
    for (const a of notInFactory) results.push({ name: a.name, status: 'skipped', reason: '项目自有技能（非 Factory 源），跳过' });
    for (const a of analysis.filter(r => r.status === 'skipped')) results.push(a);
    console.log(JSON.stringify(results, null, 2));
    return;
  }

  // ── 4. 执行 ──
  for (const a of updateSkills) {
    applyUpdate(SKILLS_ROOT, target, a);
    results.push({ name: a.name, status: 'updated', srcVer: a.srcVer, destVer: a.destVer });
  }

  // ── 5. 同步 session 命令 ──
  if (updateSkills.length > 0) {
    const selfImproveCommands = path.join(SKILLS_ROOT, 'opencode-self-improve', 'commands');
    const targetCommands = path.join(target, '.opencode/commands');
    if (fs.existsSync(selfImproveCommands)) {
      for (const file of fs.readdirSync(selfImproveCommands)) {
        const dest = path.join(targetCommands, file);
        const src = path.join(selfImproveCommands, file);
        fs.mkdirSync(targetCommands, { recursive: true });
        fs.copyFileSync(src, dest);
      }
      results.push({ name: 'session-commands', status: 'ok' });
    }
  }

  // ── 6. opencode.json 注册补全（仅已装且有源的技能）──
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
  if (!cfg.skills) cfg.skills = {};
  for (const a of updateSkills) {
    if (!cfg.skills[a.name]) {
      cfg.skills[a.name] = 'allow';
      results.push({ name: a.name, status: 'registered', action: '添加到 opencode.json' });
    }
  }
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf-8');

  console.log(JSON.stringify(results, null, 2));
}

function cmdInit(args) {
  const target = path.resolve(args[0]);
  const extraSkills = args.slice(1);
  const skillsRoot = SKILLS_ROOT;

  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    console.error(`❌ ${target} 非空目录`);
    process.exit(1);
  }

  const steps = [
    () => { fs.mkdirSync(target, { recursive: true }); },
    () => { execSync(`git init "${target}"`, { stdio: 'pipe' }); },
    () => { writeFile(target, '.opencode/opencode.json', JSON.stringify({
      skills: {
        'opencode-skill-installer': 'allow',
        'opencode-self-improve': 'allow'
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
    () => { writeFile(target, '.opencode/commands/session-diagnose.md', sessionDiagnoseMd()); },
    () => { copyDir(path.join(skillsRoot, 'opencode-skill-installer'), path.join(target, '.opencode/skills/opencode-skill-installer')); },
    () => { copyDir(path.join(skillsRoot, 'opencode-self-improve'), path.join(target, '.opencode/skills/opencode-self-improve')); },
    ...extraSkills.map(name => () => {
      copyDir(path.join(skillsRoot, name), path.join(target, '.opencode/skills', name));
      const cfgPath = path.join(target, '.opencode/opencode.json');
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      cfg.skills[name] = 'allow';
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf-8');
    }),
    () => {
      try {
        execSync(`git -C "${target}" add -A && git -C "${target}" commit -m "🎉 scaffold init: 项目骨架"`, { stdio: 'pipe' });
      } catch {}
    },
  ];

  console.log(`🏗️  搭建 ${path.basename(target)} ...`);
  for (const step of steps) step();
  console.log(`✅ scaffold 完成：${target}`);
  console.log(`\n下一步（进入目录后）：`);
  console.log(`1. 说 "/session-start" → 初始化工作区，加载技能`);
  console.log(`2. 说 "安装 xx 技能"   → 通过安装器装更多能力`);
}

function cmdAudit(args) {
  if (args.length < 1) {
    console.error('用法: node scripts/scaffold.mjs audit <target-path>');
    process.exit(1);
  }
  const target = path.resolve(args[0]);
  if (!fs.existsSync(target)) {
    console.error(JSON.stringify({ pass: false, checks: [{ name: 'target-exists', pass: false, actual: '目录不存在' }] }));
    process.exit(1);
  }

  const checks = [];

  // 1. AGENTS.md
  const agentsPath = path.join(target, 'AGENTS.md');
  if (fs.existsSync(agentsPath)) {
    const content = fs.readFileSync(agentsPath, 'utf-8');
    const requiredConstraints = ['文档参照', '全局审视', '分步确认'];
    const missing = requiredConstraints.filter(c => !content.includes(c));
    checks.push({
      name: 'AGENTS.md',
      pass: missing.length === 0,
      actual: missing.length === 0 ? `存在，${(content.match(/\| \*\*/g) || []).length} 条约束` : `缺: ${missing.join(', ')}`
    });
  } else {
    checks.push({ name: 'AGENTS.md', pass: false, actual: '文件不存在' });
  }

  // 2. .opencode/ 目录结构
  const opencodeDir = path.join(target, '.opencode');
  const expectedDirs = ['.opencode', '.opencode/skills', '.opencode/commands', '.opencode/learnings'];
  const missingDirs = expectedDirs.filter(d => !fs.existsSync(path.join(target, d)));
  checks.push({
    name: '.opencode/ 结构',
    pass: missingDirs.length === 0,
    actual: missingDirs.length === 0 ? '完整' : `缺失: ${missingDirs.join(', ')}`
  });

  // 3. opencode.json
  const cfgPath = path.join(opencodeDir, 'opencode.json');
  if (fs.existsSync(cfgPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      const skillsCount = cfg.skills ? Object.keys(cfg.skills).length : 0;
      checks.push({
        name: 'opencode.json',
        pass: true,
        actual: `格式正确，${skillsCount} 个技能注册`
      });
    } catch {
      checks.push({ name: 'opencode.json', pass: false, actual: 'JSON 格式错误' });
    }
  } else {
    checks.push({ name: 'opencode.json', pass: false, actual: '文件不存在' });
  }

  // 4. learnings/
  const learningsDir = path.join(opencodeDir, 'learnings');
  const hasLearnings = fs.existsSync(path.join(learningsDir, 'LEARNINGS.md'));
  const hasErrors = fs.existsSync(path.join(learningsDir, 'ERRORS.md'));
  checks.push({
    name: 'learnings/',
    pass: hasLearnings && hasErrors,
    actual: hasLearnings && hasErrors ? 'LEARNINGS.md + ERRORS.md' : hasLearnings ? '缺 ERRORS.md' : hasErrors ? '缺 LEARNINGS.md' : '空目录或不存在'
  });

  // 5. commands/
  const commandsDir = path.join(opencodeDir, 'commands');
  const hasCommands = fs.existsSync(commandsDir);
  const cmdCount = hasCommands ? fs.readdirSync(commandsDir).filter(f => f.endsWith('.md')).length : 0;
  checks.push({
    name: 'commands/',
    pass: hasCommands,
    actual: hasCommands ? `存在，${cmdCount} 个命令文件` : '目录不存在'
  });

  // 6. skills/
  const skillsDir = path.join(opencodeDir, 'skills');
  const hasSkills = fs.existsSync(skillsDir);
  const skillDirs = hasSkills ? fs.readdirSync(skillsDir).filter(d => fs.statSync(path.join(skillsDir, d)).isDirectory()) : [];
  checks.push({
    name: 'skills/',
    pass: hasSkills,
    actual: hasSkills ? `存在，${skillDirs.length} 个技能` : '目录不存在'
  });

  console.log(JSON.stringify({ pass: checks.every(c => c.pass), checks }, null, 2));
}

function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error('用法:');
    console.error('  node scripts/scaffold.mjs <target-path> [extraSkills...]   初始化项目');
    console.error('  node scripts/scaffold.mjs update [--dry-run] <target-path> [filter...]  更新技能');
    console.error('  node scripts/scaffold.mjs audit <target-path>             审计骨架');
    process.exit(1);
  }
  if (args[0] === 'update') return cmdUpdate(args.slice(1));
  if (args[0] === 'audit') return cmdAudit(args.slice(1));
  cmdInit(args);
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
    '| `/session-diagnose` | 会话异常 | 诊断历史会话思维链断裂点 |',
    '| `/session-end` | 会话结束 | 回顾补记，git commit |',
    '',
    '### 核心约束',
    '',
    '| 约束 | 规则 |',
    '|------|------|',
    '| **文档参照** | 先读后写 → 逐行对照 → 偏离即停 |',
    '| **全局审视** | 改进/修复/建议时先扫描现有资源再出方案，不基于对话片段直接下结论 |',
    '| **分步确认** | 多步骤任务每完成一步暂停汇报，确认后再继续 |',
    '',
    '## 日志',
    '',
    '日志遵循统一规范，详见 .opencode/skills/opencode-self-improve/SKILL.md。',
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
    '2. 扫描 `.opencode/agents/`，列出可用 agent',
    '3. 扫描 `.opencode/commands/`，列出可用命令',
    '4. 扫描 `.opencode/skills/`，加载可用技能',
    '5. 检查 `AGENTS.md`，逐条复述核心约束表',
    '6. 汇报 workspace 结构 + 就绪状态',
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
    '3. 如 Recurrence ≥ 2 或 Priority=high → 晋升。根据 learning 领域路由到对应目标：',
    '   - 与某 skill 相关 → 该 skill 的 SKILL.md 常见陷阱表',
    '   - 与某 agent 相关 → 该 agent 的 .md 文件',
    '   - 与某命令相关 → 该命令的 .md 文件',
    '   - 跨领域/通用 → grep AGENTS.md 确认未被覆盖，再决定是否加注',
    '4. 如 Recurrence ≥ 3 → 设计自动化预防（lint/guard/test）',
    '5. 检查归档条件：project-specific 超 25 条，或任意 Scope 的 Status=fixed + >30 天 → 触发归档到 ARCHIVED_LEARNINGS.md（Priority=high 或 Recurrence≥2 的条目跳过）',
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

function sessionDiagnoseMd() {
  return [
    '---',
    'description: 诊断历史会话的思维链断裂点——查数据库、读消息流、定位根因、对照约束表',
    '---',
    '',
    '收到 `/session-diagnose <session-id>` 后执行以下流程。',
    '',
    '1. 查询会话元信息（sqlite3 查 session 表）',
    '2. 提取用户消息流（sqlite3 查 part 表按时间排序）',
    '3. 扫描断裂点：用户重复纠正、复杂度升级、循环未验证、超时/失败堆积、放弃声明',
    '4. 对照 AGENTS.md 核心约束表，标记违反的约束',
    '5. 输出诊断报告：根因 + 优化建议',
  ].join('\n');
}

main();
