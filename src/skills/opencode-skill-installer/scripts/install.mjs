#!/usr/bin/env node
/**
 * opencode-skill-installer — Node.js 操作库 + CLI
 *
 * 用法:
 *   node src/install.mjs test-skill-source --path <path>
 *   node src/install.mjs get-skill-name --dir <dir> --zip <zip> --name <name>
 *   node src/install.mjs verify-integrity --path <skillDir>
 *   node src/install.mjs verify-install --name <skillName> --scope <project|global>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── 检测结构 ───────────────────────────────────────────────────
export function testSkillSource(sourcePath) {
  const isZip = sourcePath.endsWith('.zip');
  let basePath = sourcePath;

  if (isZip) {
    const tmpDir = path.join('.opencode', '.tmp', `detect_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    extractZip(sourcePath, tmpDir);
    basePath = tmpDir;
  }

  const result = {
    type: isZip ? 'zip' : 'directory',
    isFlat: false,
    skillDirs: [],
    hasAgents: false,
    hasCommands: false,
    hasScripts: false,
  };

  result.isFlat = fs.existsSync(path.join(basePath, 'SKILL.md'));
  result.skillDirs = fs.readdirSync(basePath)
    .filter(d => fs.statSync(path.join(basePath, d)).isDirectory())
    .filter(d => fs.existsSync(path.join(basePath, d, 'SKILL.md')))
    .map(d => path.join(basePath, d));
  result.hasAgents = fs.existsSync(path.join(basePath, 'agents'));
  result.hasCommands = fs.existsSync(path.join(basePath, 'commands'));
  result.hasScripts = fs.existsSync(path.join(basePath, 'scripts'));

  if (isZip && basePath !== sourcePath) {
    fs.rmSync(basePath, { recursive: true, force: true });
  }

  return result;
}

// ─── 技能名提取 ──────────────────────────────────────────────────
export function getSkillName(sourceDir, zipName = '', frontmatterName = '') {
  const candidates = [];

  let cleaned = path.basename(sourceDir);
  cleaned = cleaned.replace(/-master-[a-f0-9]+$/, '');
  cleaned = cleaned.replace(/-v?\d+\.\d+\.\d+$/, '');
  if (cleaned.includes('.')) {
    cleaned = cleaned.split('.').pop();
  }
  for (const prefix of ['skills-', 'skill-', 'github-', 'git-']) {
    if (cleaned.startsWith(prefix)) {
      cleaned = cleaned.slice(prefix.length);
      break;
    }
  }
  candidates.push(cleaned);

  if (zipName) {
    let base = path.basename(zipName, '.zip');
    base = base.replace(/-v?\d+\.\d+\.\d+$/, '');
    candidates.push(base);
  }

  if (frontmatterName) candidates.push(frontmatterName);

  for (const c of candidates) {
    if (!c) continue;
    const n = c.toLowerCase().replace(/\s+/g, '-');
    if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) return n;
  }

  return frontmatterName.toLowerCase().replace(/\s+/g, '-');
}

// ─── 版本读取 ────────────────────────────────────────────────────
export function getSkillVersion(metaPath) {
  if (!fs.existsSync(metaPath)) return null;
  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    return meta.version ?? null;
  } catch { return null; }
}

// ─── 版本对比 ────────────────────────────────────────────────────
export function compareSkillVersion(v1, v2) {
  if (!v1 || !v2) return 'unknown';

  function parse(v) {
    try { return String(v).split('.').map(Number); }
    catch { return null; }
  }
  const p1 = parse(v1);
  const p2 = parse(v2);
  if (!p1 || !p2) return 'unknown';

  const maxLen = Math.max(p1.length, p2.length);
  while (p1.length < maxLen) p1.push(0);
  while (p2.length < maxLen) p2.push(0);

  for (let i = 0; i < maxLen; i++) {
    if (p1[i] > p2[i]) return 'downgrade';
    if (p1[i] < p2[i]) return 'upgrade';
  }
  return 'equal';
}

// ─── 复制技能到目标 ─────────────────────────────────────────────
export function copySkillToTarget(sourcePath, targetBase, skillName) {
  const target = path.join(targetBase, skillName);
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
  fs.cpSync(sourcePath, target, { recursive: true, force: true });
  return target;
}

// ─── 部署命令文件 ────────────────────────────────────────────────
export function deployCommandFiles(sourceCommandsDir, scope) {
  const cmdFiles = fs.readdirSync(sourceCommandsDir).filter(f => f.endsWith('.md'));
  const cmdTarget = scope === 'project'
    ? '.opencode/commands'
    : path.join(getHomeDir(), '.config', 'opencode', 'commands');

  if (!fs.existsSync(cmdTarget)) {
    fs.mkdirSync(cmdTarget, { recursive: true });
  }

  const deployed = [];
  for (const file of cmdFiles) {
    const dest = path.join(cmdTarget, file);
    if (fs.existsSync(dest)) {
      console.warn(`命令已存在: ${file} — 等待 AI 确认覆盖`);
    }
    fs.copyFileSync(path.join(sourceCommandsDir, file), dest);
    deployed.push(file);
  }
  return deployed;
}

// ─── 清理已部署命令 ─────────────────────────────────────────────
export function removeDeployedCommands(commandNames, scope) {
  const cmdDir = scope === 'project'
    ? '.opencode/commands'
    : path.join(getHomeDir(), '.config', 'opencode', 'commands');

  const removed = [];
  for (const name of commandNames) {
    const fp = path.join(cmdDir, name);
    if (fs.existsSync(fp)) {
      fs.rmSync(fp, { force: true });
      removed.push(name);
    }
  }
  return removed;
}

// ─── 更新 opencode.json[c] ──────────────────────────────────────
export function updateOpencodeConfig(skillName, scope, remove = false) {
  const cfgPath = scope === 'project'
    ? '.opencode/opencode.json'
    : path.join(getHomeDir(), '.config', 'opencode', 'opencode.jsonc');

  let cfg = {};
  if (fs.existsSync(cfgPath)) {
    cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
  }

  if (!cfg.skills) cfg.skills = {};

  if (remove) {
    delete cfg.skills[skillName];
  } else {
    cfg.skills[skillName] = 'allow';
  }

  // 自动清理无效的 agents 和 commands 键（非 schema 合法顶层键）
  if (cfg.agents) {
    const removedAgents = cfg.agents;
    delete cfg.agents;
    console.warn(`已移除无效的 agents 条目：${JSON.stringify(removedAgents)}`);
    console.warn('代理通过 .opencode/agents/*.md 文件自动发现，无需在 opencode.json 中注册');
  }
  if (cfg.commands) {
    const removedCmds = cfg.commands;
    delete cfg.commands;
    console.warn(`已移除无效的 commands 条目：${JSON.stringify(removedCmds)}`);
    console.warn('命令通过 .opencode/commands/*.md 文件自动发现，无需在 opencode.json 中注册');
  }

  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf-8');
}

// ─── 卸载技能目录 ────────────────────────────────────────────────
export function removeSkillDirectory(skillName, scope) {
  const dir = scope === 'project'
    ? path.join('.opencode', 'skills', skillName)
    : path.join(getHomeDir(), '.config', 'opencode', 'skills', skillName);

  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
    return true;
  }
  return false;
}

// ─── 列出已安装技能 ─────────────────────────────────────────────
export function getInstalledSkills(scope) {
  const base = scope === 'project'
    ? path.join('.opencode', 'skills')
    : path.join(getHomeDir(), '.config', 'opencode', 'skills');

  if (!fs.existsSync(base)) return [];

  return fs.readdirSync(base).filter(d => {
    try {
      return fs.statSync(path.join(base, d)).isDirectory() &&
             fs.existsSync(path.join(base, d, 'SKILL.md'));
    } catch { return false; }
  });
}

// ─── 清理临时目录 ────────────────────────────────────────────────
export function clearTempDirectory() {
  const tmp = path.join('.opencode', '.tmp');
  if (fs.existsSync(tmp)) {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// ─── 解析 SKILL.md frontmatter ───────────────────────────────────
export function parseSkillFrontmatter(skillDir) {
  const skillPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillPath)) return null;
  let content = fs.readFileSync(skillPath, 'utf-8');
  content = content.replace(/\r\n/g, '\n');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;
  const fm = {};
  for (const line of match[1].split('\n')) {
    const sep = line.indexOf(':');
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    const val = line.slice(sep + 1).trim();
    fm[key] = val;
  }
  return fm;
}

// ─── §7a 源包完整性验证 ──────────────────────────────────────────
export function verifyIntegrity(sourceDir) {
  const checks = [];
  const dirName = path.basename(sourceDir);
  const metaPath = path.join(sourceDir, '_meta.json');
  const fm = parseSkillFrontmatter(sourceDir);

  // _meta.json 存在？
  const metaExists = fs.existsSync(metaPath);
  checks.push({ name: '_meta.json 存在', pass: metaExists, actual: metaExists ? '存在' : '缺失' });

  if (metaExists && fm) {
    let meta;
    try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')); } catch { meta = null; }

    if (meta) {
      // version 一致性
      const v1 = String(meta.version ?? '');
      const v2 = String(fm.version ?? '');
      const verMatch = v1 === v2;
      checks.push({ name: 'version 一致', pass: verMatch, expected: `${v1} === ${v2}`, actual: verMatch ? '一致' : `❌ _meta.json ${v1} vs SKILL.md ${v2}` });

      // slug 一致性
      const s1 = String(meta.slug ?? '');
      const s2 = String(fm.slug ?? '');
      const slugMatch = s1 === s2;
      checks.push({ name: 'slug 一致', pass: slugMatch, expected: `${s1} === ${s2}`, actual: slugMatch ? '一致' : `❌ _meta.json ${s1} vs SKILL.md ${s2}` });

      // 目录名 vs slug
      const dirMatch = dirName === s1;
      checks.push({ name: '目录名匹配 slug', pass: dirMatch, expected: `"${dirName}" === "${s1}"`, actual: dirMatch ? '一致' : `❌ 目录 "${dirName}" vs slug "${s1}"` });
    } else {
      checks.push({ name: '_meta.json 可解析', pass: false, actual: 'JSON 解析失败' });
    }
  } else {
    if (!metaExists) checks.push({ name: 'version 一致', pass: false, actual: '无 _meta.json，跳过' });
    if (!fm) checks.push({ name: 'slug 一致', pass: false, actual: '无 SKILL.md frontmatter，跳过' });
  }

  const allPass = checks.every(c => c.pass);
  return { pass: allPass, checks };
}

// ─── §7b 安装后验证 ──────────────────────────────────────────────
export function verifyInstall(skillName, scope) {
  const base = scope === 'project'
    ? path.join('.opencode', 'skills', skillName)
    : path.join(getHomeDir(), '.config', 'opencode', 'skills', skillName);

  const checks = [];

  // SKILL.md 存在
  const skillPath = path.join(base, 'SKILL.md');
  const hasSkill = fs.existsSync(skillPath);
  checks.push({ name: 'SKILL.md 存在', pass: hasSkill, actual: hasSkill ? '存在' : '缺失' });

  // 名称可解析且合法
  const parsedName = hasSkill ? getSkillName(base) : null;
  const nameValid = parsedName ? /^[a-z0-9]+(-[a-z0-9]+)*$/.test(parsedName) : false;
  checks.push({ name: '命名合法', pass: nameValid, actual: nameValid ? parsedName : (parsedName ? `非法: ${parsedName}` : '无法解析') });

  // _meta.json 可读
  const metaPath = path.join(base, '_meta.json');
  const metaOk = !fs.existsSync(metaPath) || !!getSkillVersion(metaPath);
  checks.push({ name: '_meta.json 可读', pass: metaOk, actual: metaOk ? 'OK' : '解析失败' });

  // opencode.json 已配置
  const cfgPath = '.opencode/opencode.json';
  let cfgOk = false;
  if (fs.existsSync(cfgPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      cfgOk = cfg?.skills?.[skillName] === 'allow';
    } catch { cfgOk = false; }
  }
  checks.push({ name: 'opencode.json 已配置', pass: cfgOk, actual: cfgOk ? skillName + '=allow' : '未配置或缺失' });

  // 配套命令已部署
  const hasCommands = fs.existsSync(path.join(base, 'commands'));
  if (hasCommands) {
    const cmdTarget = scope === 'project'
      ? '.opencode/commands'
      : path.join(getHomeDir(), '.config', 'opencode', 'commands');
    const cmdFiles = fs.readdirSync(path.join(base, 'commands')).filter(f => f.endsWith('.md'));
    const deployed = cmdFiles.filter(f => fs.existsSync(path.join(cmdTarget, f)));
    const cmdsOk = deployed.length === cmdFiles.length;
    checks.push({ name: '配套命令已部署', pass: cmdsOk, actual: `${deployed.length}/${cmdFiles.length}` });
  }

  // 配套脚本已复制
  const hasScripts = fs.existsSync(path.join(base, 'scripts'));
  if (hasScripts) {
    const scriptsOk = fs.readdirSync(path.join(base, 'scripts')).length > 0;
    checks.push({ name: '配套脚本已复制', pass: scriptsOk, actual: scriptsOk ? '非空' : '空目录' });
  }

  const allPass = checks.every(c => c.pass);
  return { pass: allPass, checks, base };
}

// ─── 辅助 ────────────────────────────────────────────────────────
function getHomeDir() {
  return process.env.USERPROFILE || process.env.HOME || '.';
}

function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const isWin = process.platform === 'win32';

  const tools = isWin
    ? [
        // Win: powershell Expand-Archive 最通用
        { cmd: 'powershell', args: ['-NoProfile', '-Command', `Expand-Archive -Path '${zipPath}' -DestinationPath '${destDir}' -Force`] },
        // 回退 7z
        { cmd: '7z', args: ['x', zipPath, `-o${destDir}`, '-y'] },
      ]
    : [
        // Linux/macOS: unzip
        { cmd: 'unzip', args: ['-o', zipPath, '-d', destDir] },
        // 回退 tar
        { cmd: 'tar', args: ['xf', zipPath, '-C', destDir] },
      ];

  for (const tool of tools) {
    try {
      const r = spawnSync(tool.cmd, tool.args, { stdio: 'pipe', timeout: 300000 });
      if (r.status === 0) return;
    } catch {
      continue;
    }
  }

  const hint = isWin
    ? '请确保 PowerShell 可用，或安装 7-Zip'
    : '请确保 unzip 或 tar 可用';
  throw new Error(`无法解压 zip: ${zipPath}，${hint}`);
}

// ─── CLI 模式 ────────────────────────────────────────────────────
function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd) {
    console.log(`
用法: node src/install.mjs <command> [options]

命令:
  test-skill-source    --path <p>       检测源结构
  get-skill-name       --dir <d> [--zip <z>] [--name <n>]  提取技能名
  get-skill-version    --path <p>       读取版本
  compare-version      --v1 <a> --v2 <b>  版本对比
  verify-integrity     --path <dir>     §7a 源包完整性验证
  verify-install       --name <n> --scope <s>  §7b 安装后验证
  get-installed        --scope <s>      列出已安装技能
  clear-temp                             清理临时目录
`);
    return;
  }

  function flag(name) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; }

  switch (cmd) {
    case 'test-skill-source': {
      const p = flag('--path');
      if (!p) { console.error('需 --path'); process.exit(1); }
      console.log(JSON.stringify(testSkillSource(p), null, 2));
      break;
    }
    case 'get-skill-name': {
      const dir = flag('--dir');
      const zip = flag('--zip') || '';
      const name = flag('--name') || '';
      if (!dir) { console.error('需 --dir'); process.exit(1); }
      console.log(getSkillName(dir, zip, name));
      break;
    }
    case 'get-skill-version': {
      const p = flag('--path');
      if (!p) { console.error('需 --path'); process.exit(1); }
      console.log(getSkillVersion(p) ?? 'null');
      break;
    }
    case 'compare-version': {
      const v1 = flag('--v1');
      const v2 = flag('--v2');
      if (!v1 || !v2) { console.error('需 --v1 --v2'); process.exit(1); }
      console.log(compareSkillVersion(v1, v2));
      break;
    }
    case 'verify-integrity': {
      const p = flag('--path');
      if (!p) { console.error('需 --path'); process.exit(1); }
      console.log(JSON.stringify(verifyIntegrity(p), null, 2));
      break;
    }
    case 'verify-install': {
      const name = flag('--name');
      const scope = flag('--scope') || 'project';
      if (!name) { console.error('需 --name'); process.exit(1); }
      console.log(JSON.stringify(verifyInstall(name, scope), null, 2));
      break;
    }
    case 'get-installed': {
      const scope = flag('--scope') || 'project';
      const list = getInstalledSkills(scope);
      console.log(list.length ? list.join('\n') : '(none)');
      break;
    }
    case 'clear-temp':
      clearTempDirectory();
      console.log('OK');
      break;
    default:
      console.error(`未知命令: ${cmd}`);
      process.exit(1);
  }
}

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.argv[1].endsWith('install.mjs'))) {
  main();
}
