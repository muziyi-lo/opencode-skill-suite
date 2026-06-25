#!/usr/bin/env node
/**
 * opencode-skill-installer — Node.js 操作库 + CLI
 *
 * 用法:
 *   node scripts/install.mjs test-skill-source --path <path>
 *   node scripts/install.mjs get-skill-name --dir <dir> --zip <zip> --name <name>
 *   node scripts/install.mjs verify-integrity --path <skillDir>
 *   node scripts/install.mjs verify-install --name <skillName> --scope <project|global>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 目标项目根目录，默认为 CWD。自举安装时通过 setTargetRoot() 或 CLI --target 覆盖 */
let targetRoot = process.cwd();
export function setTargetRoot(root) { targetRoot = root; }
function op(rel) { return path.join(targetRoot, rel); }

// ─── 检测结构 ───────────────────────────────────────────────────
export function testSkillSource(sourcePath) {
  const isZip = sourcePath.endsWith('.zip');
  let basePath = sourcePath;
  let extractedPath = null;

  if (isZip) {
    const tmpDir = op(path.join('.opencode', '.tmp', `detect_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`));
    extractZip(sourcePath, tmpDir);
    basePath = tmpDir;
    extractedPath = tmpDir;
  }

  const result = buildSourceResult(isZip, basePath);
  result.extractedPath = extractedPath;
  return result;
}

function buildSourceResult(isZip, basePath) {
  const result = {
    type: isZip ? 'zip' : 'directory',
    isFlat: false,
    skillDirs: [],
    hasAgents: false,
    hasCommands: false,
    hasScripts: false,
  };

  result.isFlat = fs.existsSync(path.join(basePath, 'SKILL.md'));
  try {
    result.skillDirs = fs.readdirSync(basePath)
      .filter(d => fs.statSync(path.join(basePath, d)).isDirectory())
      .filter(d => fs.existsSync(path.join(basePath, d, 'SKILL.md')))
      .map(d => path.join(basePath, d));
  } catch {
    result.skillDirs = [];
  }
  result.hasAgents = fs.existsSync(path.join(basePath, 'agents'));
  result.hasCommands = fs.existsSync(path.join(basePath, 'commands'));
  result.hasScripts = fs.existsSync(path.join(basePath, 'scripts'));
  result.hasPlugins = fs.existsSync(path.join(basePath, 'plugins'));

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
export function copySkillToTarget(sourcePath, targetBase, skillName, force = false) {
  const target = path.join(targetBase, skillName);
  if (fs.existsSync(target)) {
    if (!force) return { conflict: true, target };
    fs.rmSync(target, { recursive: true, force: true });
  }
  fs.cpSync(sourcePath, target, { recursive: true, force: true });
  return { conflict: false, target };
}

// ─── 部署命令文件 ────────────────────────────────────────────────
export function deployCommandFiles(source, scope, force = false) {
  const cmdTarget = scope === 'project'
    ? op('.opencode/commands')
    : path.join(getHomeDir(), '.config', 'opencode', 'commands');

  if (!fs.existsSync(cmdTarget)) {
    fs.mkdirSync(cmdTarget, { recursive: true });
  }

  const stat = fs.statSync(source, { throwIfNoEntry: false });
  if (!stat) return { deployed: [], conflicts: [], error: 'source not found' };

  const entries = stat.isFile()
    ? (source.endsWith('.md') ? [path.basename(source)] : [])
    : fs.readdirSync(source).filter(f => f.endsWith('.md'));

  const sourceDir = stat.isFile() ? path.dirname(source) : source;
  const conflicts = [];
  for (const file of entries) {
    const dest = path.join(cmdTarget, file);
    if (fs.existsSync(dest)) {
      if (!force) { conflicts.push(file); continue; }
    }
    fs.copyFileSync(path.join(sourceDir, file), dest);
  }
  return { deployed: entries.filter(f => !conflicts.includes(f)), conflicts };
}

// ─── 部署插件文件 ────────────────────────────────────────────────
export function deployPluginFiles(sourcePluginsDir, force = false) {
  const pluginFiles = fs.readdirSync(sourcePluginsDir).filter(f => f.endsWith('.ts'));
  const pluginTarget = op('.opencode/plugins');

  if (!fs.existsSync(pluginTarget)) {
    fs.mkdirSync(pluginTarget, { recursive: true });
  }

  const conflicts = [];
  for (const file of pluginFiles) {
    const dest = path.join(pluginTarget, file);
    if (fs.existsSync(dest)) {
      if (!force) { conflicts.push(file); continue; }
    }
    fs.copyFileSync(path.join(sourcePluginsDir, file), dest);
  }
  return { deployed: force ? pluginFiles : pluginFiles.filter(f => !conflicts.includes(f)), conflicts };
}

// ─── 清理已部署插件 ──────────────────────────────────────────────
export function removeDeployedPlugins(pluginNames) {
  const pluginDir = op('.opencode/plugins');
  const removed = [];
  for (const name of pluginNames) {
    const fp = path.join(pluginDir, name);
    if (fs.existsSync(fp)) {
      fs.rmSync(fp, { force: true });
      removed.push(name);
    }
  }
  return removed;
}

// ─── 清理已部署命令 ─────────────────────────────────────────────
export function removeDeployedCommands(commandNames, scope) {
  const cmdDir = scope === 'project'
    ? op('.opencode/commands')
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

// ─── 部署类型映射（技能子目录 → 共享目标目录）─────────────────────────
const DEPLOYABLE_TYPES = {
  commands: { ext: '.md' },
  plugins: { ext: '.ts' },
  agents: { ext: '.md' },
};

/**
 * 获取某部署类型在旧技能目录的快照文件列表
 */
export function getDeployedFiles(skillDir, type) {
  const dir = path.join(skillDir, type);
  if (!fs.existsSync(dir)) return [];
  const cfg = DEPLOYABLE_TYPES[type];
  return fs.readdirSync(dir).filter(f => !cfg?.ext || f.endsWith(cfg.ext));
}

/**
 * 清理旧版遗留的部署文件（旧有新版无）
 * 从共享目录删除属于本技能的旧文件，不影响别的技能
 */
function removeStaleDeployed(oldFiles, newFiles, type, scope) {
  const stale = oldFiles.filter(f => !newFiles.includes(f));
  if (stale.length === 0) return [];

  if (type === 'commands') return removeDeployedCommands(stale, scope);
  if (type === 'plugins') return removeDeployedPlugins(stale);

  // agents
  const agentDir = op('.opencode/agents');
  const removed = [];
  for (const f of stale) {
    const fp = path.join(agentDir, f);
    if (fs.existsSync(fp)) { fs.rmSync(fp, { force: true }); removed.push(f); }
  }
  return removed;
}

/**
 * 完整 sync 一个部署类型：
 *   ① 清理旧版残留 → ② 部署新版文件
 *
 * @param {string[]} oldFiles    旧版快照文件列表（getDeployedFiles 输出）
 * @param {string}   newTypeDir  新版某类型目录（新技能目录下的 commands/ 等）
 * @param {string}   type        'commands' | 'plugins' | 'agents'
 * @param {string}   scope       'project' | 'global'
 * @param {boolean}  force       新装=true覆盖/升级重装=true/升级走sync时自动force
 * @returns {{ removed: string[], deployed: string[] }}
 */
export function syncDeployedFiles(oldFiles, newTypeDir, type, scope, force = false) {
  if (!fs.existsSync(newTypeDir)) {
    process.stderr.write(`[WARN] sync-deployed: 源目录不存在: ${newTypeDir}，跳过类型 ${type}\n`);
    return { removed: removeStaleDeployed(oldFiles, [], type, scope), deployed: [] };
  }
  const newFiles = fs.readdirSync(newTypeDir).filter(f => {
      const cfg = DEPLOYABLE_TYPES[type];
      return !cfg?.ext || f.endsWith(cfg.ext);
    });

  // ① 清理旧版残留
  const removed = removeStaleDeployed(oldFiles, newFiles, type, scope);

  // ② 部署新版
  let deployed = [];
  if (newFiles.length > 0) {
    if (type === 'commands') {
      const r = deployCommandFiles(newTypeDir, scope, force);
      deployed = r.deployed;
    } else if (type === 'plugins') {
      const r = deployPluginFiles(newTypeDir, force);
      deployed = r.deployed;
    } else if (type === 'agents') {
      const agentTarget = op('.opencode/agents');
      if (!fs.existsSync(agentTarget)) fs.mkdirSync(agentTarget, { recursive: true });
      for (const f of newFiles) {
        fs.copyFileSync(path.join(newTypeDir, f), path.join(agentTarget, f));
      }
      deployed = newFiles;
    }
  }

  return { removed, deployed };
}

// ─── 更新 opencode.json[c]（仅清理无效格式，不写入权限——默认 *:*:allow 已覆盖）───
export function updateOpencodeConfig(skillName, scope, remove = false) {
  const cfgPath = scope === 'project'
    ? op('.opencode/opencode.json')
    : path.join(getHomeDir(), '.config', 'opencode', 'opencode.jsonc');

  let cfg = {};
  if (fs.existsSync(cfgPath)) {
    cfg = readConfigSafe(cfgPath);
  } else {
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf-8');
    return { created: true };
  }

  let changed = false;

  // 清理旧格式 skills.<name> 对象残留（V2 无效——skills 应为 string[]）
  if (cfg.skills && typeof cfg.skills === 'object' && !Array.isArray(cfg.skills)) {
    if (cfg.skills[skillName]) { delete cfg.skills[skillName]; changed = true; }
    if (Object.keys(cfg.skills).length === 0) { delete cfg.skills; changed = true; }
  }

  // 卸载：移除 permissions 数组中对应 deny/allow 条目
  if (remove && Array.isArray(cfg.permissions)) {
    const before = cfg.permissions.length;
    cfg.permissions = cfg.permissions.filter(r => !(r.action === 'skill' && r.resource === skillName));
    if (cfg.permissions.length !== before) changed = true;
    if (cfg.permissions.length === 0) { delete cfg.permissions; changed = true; }
  }

  // 清理无效的 agents/commands 键（无论是否有其他变更都执行）
  if (cfg.agents) { delete cfg.agents; changed = true; }
  if (cfg.commands) { delete cfg.commands; changed = true; }

  if (changed) {
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf-8');
  }

  return { changed };
}

// ─── 卸载技能目录 ────────────────────────────────────────────────
export function removeSkillDirectory(skillName, scope) {
  const dir = scope === 'project'
    ? op(path.join('.opencode', 'skills', skillName))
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
    ? op('.opencode/skills')
    : path.join(getHomeDir(), '.config', 'opencode', 'skills');

  if (!fs.existsSync(base)) return [];

  return fs.readdirSync(base).filter(d => {
    try {
      return fs.statSync(path.join(base, d)).isDirectory() &&
             fs.existsSync(path.join(base, d, 'SKILL.md'));
    } catch { return false; }
  });
}

// ─── 清理配置中已不存在的技能条目 ───────────────────────
export function cleanStaleConfigEntries(scope) {
  const cfgPath = scope === 'project'
    ? op('.opencode/opencode.json')
    : path.join(getHomeDir(), '.config', 'opencode', 'opencode.jsonc');

  if (!fs.existsSync(cfgPath)) return [];

  let cfg;
  try { cfg = readConfigSafe(cfgPath); }
  catch { return []; }

  const removed = [];

  // 旧格式 cfg.skills{} 整段冗余 —— opencode 自动发现技能，无需在配置中注册
  if (cfg.skills && typeof cfg.skills === 'object' && !Array.isArray(cfg.skills)) {
    const names = Object.keys(cfg.skills);
    removed.push(`skills{} (${names.length} 条目: ${names.join(', ')})`);
    delete cfg.skills;
  }

  // 旧格式 cfg.permission.skill{} 整段冗余
  if (cfg.permission?.skill && typeof cfg.permission.skill === 'object') {
    const names = Object.keys(cfg.permission.skill);
    removed.push(`permission.skill{} (${names.length} 条目: ${names.join(', ')})`);
    delete cfg.permission.skill;
    if (Object.keys(cfg.permission).length === 0) delete cfg.permission;
  }

  // 新格式: cfg.permissions[] 数组仅清除指向已卸载技能的条目
  if (Array.isArray(cfg.permissions)) {
    const installed = getInstalledSkills(scope);
    const filtered = cfg.permissions.filter(r => {
      if (r.action !== 'skill') return true;
      if (installed.includes(r.resource)) return true;
      removed.push(`permissions:${r.resource}`);
      return false;
    });
    if (filtered.length !== cfg.permissions.length) {
      cfg.permissions = filtered;
      if (cfg.permissions.length === 0) delete cfg.permissions;
    }
  }

  if (removed.length > 0) {
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf-8');
  }

  return removed;
}

// ─── 清理临时目录 ────────────────────────────────────────────────
export function clearTempDirectory() {
  const tmp = op('.opencode/.tmp');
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
    ? op(path.join('.opencode', 'skills', skillName))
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
  const metaOk = fs.existsSync(metaPath) && !!getSkillVersion(metaPath);
  checks.push({ name: '_meta.json 可读', pass: metaOk, actual: metaOk ? 'OK' : (fs.existsSync(metaPath) ? '解析失败' : '缺失') });

  // 技能目录完整（SKILL.md + 关键文件存在，默认 *:*:allow 已覆盖，无需检查权限配置）

  // 配套插件已部署
  const hasPlugins = fs.existsSync(path.join(base, 'plugins'));
  if (hasPlugins) {
    const pluginTarget = op('.opencode/plugins');
    const pluginFiles = fs.readdirSync(path.join(base, 'plugins')).filter(f => f.endsWith('.ts'));
    const deployed = pluginFiles.filter(f => fs.existsSync(path.join(pluginTarget, f)));
    const pluginsOk = deployed.length === pluginFiles.length;
    checks.push({ name: '配套插件已部署', pass: pluginsOk, actual: `${deployed.length}/${pluginFiles.length}` });
  }

  // 配套命令已部署
  const hasCommands = fs.existsSync(path.join(base, 'commands'));
  if (hasCommands) {
    const cmdTarget = scope === 'project'
      ? op('.opencode/commands')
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

function readConfigSafe(cfgPath) {
  const raw = fs.readFileSync(cfgPath, 'utf-8');
  try { return JSON.parse(raw); } catch {
    return JSON.parse(raw.replace(/,\s*([}\]])/g, '$1'));
  }
}

export function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const isWin = process.platform === 'win32';

  const escapePS = (s) => s.replace(/'/g, "''");

  const tools = isWin
    ? [
        // Win: powershell Expand-Archive 最通用（-NoProfile 跳过执行策略检查）
        { cmd: 'powershell', args: ['-ExecutionPolicy', 'Bypass', '-NoProfile', '-Command', `Expand-Archive -Path '${escapePS(zipPath)}' -DestinationPath '${escapePS(destDir)}' -Force`] },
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
      if (fs.existsSync(destDir)) fs.rmSync(destDir, { recursive: true, force: true });
      fs.mkdirSync(destDir, { recursive: true });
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
  let args = process.argv.slice(2);

  // --target 指定目标项目根目录（自举安装用），被消费后从 args 移除
  const targetIdx = args.indexOf('--target');
  if (targetIdx >= 0 && args[targetIdx + 1]) {
    setTargetRoot(path.resolve(args[targetIdx + 1]));
    args = args.filter((_, i) => i !== targetIdx && i !== targetIdx + 1);
  }

  const cmd = args[0];

  if (!cmd) {
     console.log(`
 用法: node scripts/install.mjs <command> [options] [--target <path>]

 命令:
   test-skill-source    --path <p>       检测源结构
   get-skill-name       --dir <d> [--zip <z>] [--name <n>]  提取技能名
   get-skill-version    --path <p>       读取版本
   compare-version      --v1 <a> --v2 <b>  版本对比
   verify-integrity     --path <dir>     §7a 源包完整性验证
   verify-install       --name <n> --scope <s>  §7b 安装后验证
   get-installed        --scope <s>      列出已安装技能
   copy-skill           --source <p> --name <n> --scope <s>  复制技能到目标
   update-config        --name <n> --scope <s> [--remove]  更新配置
   deploy-commands      --source <p> --scope <s> [--force]  部署命令文件
   deploy-plugins       --source <p> [--force]             部署插件文件
    clean-stale          --scope <s>      清理 config 中已不存在的技能条目
    get-deployed-files   --dir <d> --type <t>  快照技能某部署类型的文件列表
    sync-deployed        --old-files <json> --source <p> --type <t> [--scope <s>] [--force]  完整 sync（清理残留+部署新版）
    clear-temp                             清理临时目录

 全局选项:
   --target <path>     指定目标项目根目录（默认 CWD）。自举安装时使用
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
    case 'clean-stale': {
      const scope = flag('--scope') || 'project';
      const removed = cleanStaleConfigEntries(scope);
      if (removed.length > 0) {
        console.log(`已清理 stale 条目: ${removed.join(', ')}`);
      } else {
        console.log('无 stale 条目');
      }
      break;
    }
    case 'copy-skill': {
      const source = flag('--source');
      const scope = flag('--scope') || 'project';
      const name = flag('--name');
      if (!source || !name) { console.error('需 --source --name'); process.exit(1); }
      const targetBase = scope === 'project'
        ? op('.opencode/skills')
        : path.join(getHomeDir(), '.config', 'opencode', 'skills');
      const result = copySkillToTarget(source, targetBase, name, args.includes('--force'));
      console.log(JSON.stringify({ copied: !result.conflict, ...result }));
      break;
    }
    case 'update-config': {
      const name = flag('--name');
      const scope = flag('--scope') || 'project';
      const remove = args.includes('--remove');
      if (!name) { console.error('需 --name'); process.exit(1); }
      const result = updateOpencodeConfig(name, scope, remove);
      console.log(JSON.stringify(result));
      break;
    }
    case 'deploy-commands': {
      const source = flag('--source');
      const scope = flag('--scope') || 'project';
      const force = args.includes('--force');
      if (!source) { console.error('需 --source'); process.exit(1); }
      console.log(JSON.stringify(deployCommandFiles(source, scope, force)));
      break;
    }
    case 'deploy-plugins': {
      const source = flag('--source');
      const force = args.includes('--force');
      if (!source) { console.error('需 --source'); process.exit(1); }
      console.log(JSON.stringify(deployPluginFiles(source, force)));
      break;
    }
    case 'get-deployed-files': {
      const skillDir = flag('--dir');
      const type = flag('--type');
      if (!skillDir || !type) { console.error('需 --dir --type'); process.exit(1); }
      console.log(JSON.stringify(getDeployedFiles(skillDir, type)));
      break;
    }
    case 'sync-deployed': {
      const oldFilesRaw = flag('--old-files');
      const src = flag('--source');
      const type = flag('--type');
      const scope = flag('--scope') || 'project';
      const force = args.includes('--force');
      if (!oldFilesRaw || !src || !type) { console.error('需 --old-files --source --type'); process.exit(1); }
      const oldFiles = JSON.parse(oldFilesRaw);
      console.log(JSON.stringify(syncDeployedFiles(oldFiles, src, type, scope, force)));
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
