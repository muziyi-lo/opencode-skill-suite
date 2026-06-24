import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');

function readConfig() {
  const cfgPath = path.join(SKILL_ROOT, 'packager.json');
  if (!fs.existsSync(cfgPath)) return { backupDir: 'MySKILLs' };
  try { return JSON.parse(fs.readFileSync(cfgPath, 'utf-8')); }
  catch { return { backupDir: 'MySKILLs' }; }
}

// ── PowerShell helper ──

function runPs(scriptBody, args = {}) {
  const tmpDir = path.resolve(readConfig().backupDir);
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, `.ps-temp-${Date.now()}.ps1`);
  const paramDecl = Object.keys(args).map(k => `[string]$${k}`).join(',');
  const assignLines = Object.entries(args).map(([k, v]) => `$${k} = '${String(v).replace(/'/g, "''")}'`);
  fs.writeFileSync(tmpFile, [
    `param(${paramDecl})`,
    ...assignLines,
    scriptBody
  ].join('\n'), 'utf-8');
  try {
    const paramArgs = Object.keys(args).map(k => `-${k} "${String(args[k]).replace(/"/g, '\\"')}"`).join(' ');
    return execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${tmpFile}" ${paramArgs}`, { stdio: 'pipe', timeout: 30000 });
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

function runPsAndGetOutput(scriptBody, args = {}) {
  return runPs(scriptBody, args).toString().trim();
}

// ── Helpers ──

function readFrontmatter(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const slug = content.match(/^slug:\s*(.+)$/m)?.[1]?.trim();
  const version = content.match(/^version:\s*(.+)$/m)?.[1]?.trim();
  return { slug, version };
}

function readMetaJson(filePath) {
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function collectFiles(dir, excludeFiles = [], includeMeta = false) {
  const EXCLUDE_DIRS = new Set(['__pycache__', '.tmp-vld', 'backups', 'node_modules', '.git']);
  const EXCLUDE_FILES = new Set(excludeFiles);
  const walk = (d) => {
    const files = [];
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (!includeMeta && entry.name === '_meta.json') continue;
      if (entry.name.endsWith('.zip')) continue;
      if (EXCLUDE_FILES.has(entry.name)) continue;
      if (entry.isDirectory() && EXCLUDE_DIRS.has(entry.name)) continue;
      const full = path.join(d, entry.name);
      const rel = path.relative(dir, full).replace(/\\/g, '/');
      if (EXCLUDE_FILES.has(rel)) continue;
      if (entry.isDirectory()) {
        for (const sub of walk(full)) files.push(sub);
      } else {
        files.push(rel);
      }
    }
    return files;
  };
  return walk(dir).sort();
}

// ── Main ──

function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error('用法: node src/pack.mjs <skill-dir> [output-dir]');
    console.error('   skill-dir   技能目录路径');
    console.error('   output-dir  输出目录 (默认 MySKILLs/)');
    process.exit(1);
  }

  const skillDir = path.resolve(args[0]);
  const cfg = readConfig();
  const defaultBackup = path.resolve(cfg.backupDir);
  const outDir = args[1] ? path.resolve(args[1]) : defaultBackup;
  const skillName = path.basename(skillDir);

  // 读被打包技能的 _meta.json，获取 excludeFiles
  const targetMeta = readMetaJson(path.join(skillDir, '_meta.json'));
  // 默认排除通用运行时配置，不依赖技能端声明
  const ALWAYS_EXCLUDE = new Set(['packager.json']);
  const EXCLUDE_FILES = new Set([...ALWAYS_EXCLUDE, ...(targetMeta.excludeFiles || [])]);

  // 守卫：禁止输出到源目录内部（导致自引用验证失败）
  if (outDir.startsWith(skillDir + path.sep) || outDir === skillDir) {
    console.error(`❌ 输出目录 (${outDir}) 在源技能目录内部，会导致验证自引用`);
    process.exit(1);
  }

  // ── 1. Read frontmatter ──
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    console.error(`❌ ${skillMdPath} 不存在`);
    process.exit(1);
  }

  const fm = readFrontmatter(skillMdPath);
  if (!fm.slug || !fm.version) {
    console.error('❌ SKILL.md frontmatter 缺少 slug 或 version');
    process.exit(1);
  }

  console.log(`📖 ${skillName}  →  ${fm.slug} v${fm.version}`);

  // ── 2. Update _meta.json ──
  const metaPath = path.join(skillDir, '_meta.json');
  const meta = readMetaJson(metaPath);
  if (meta.slug && meta.slug !== fm.slug) {
    console.error(`❌ _meta.json slug (${meta.slug}) 与 SKILL.md slug (${fm.slug}) 不一致`);
    process.exit(1);
  }
  if (meta.version && meta.version !== fm.version) {
    console.error(`❌ _meta.json version (${meta.version}) 与 SKILL.md version (${fm.version}) 不一致`);
    process.exit(1);
  }

  meta.slug = fm.slug;
  meta.version = fm.version;
  meta.publishedAt = Date.now();
  if (!meta.ownerId) meta.ownerId = 'kn7a4249ckhw6m3gfq7hspvk9s82jsbp';
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
  console.log(`✅ _meta.json 已更新 (publishedAt=${meta.publishedAt})`);

  // ── 3. Clean old packages ──
  fs.mkdirSync(outDir, { recursive: true });
  const oldPattern = new RegExp(`^${fm.slug}-.+\\.zip$`);
  let cleaned = 0;
  for (const f of fs.readdirSync(outDir)) {
    if (oldPattern.test(f)) {
      fs.unlinkSync(path.join(outDir, f));
      cleaned++;
    }
  }
  if (cleaned) console.log(`🧹 已清理 ${cleaned} 个旧包`);

  // ── 4. Create zip ──
  const zipName = `${fm.slug}-${fm.version}.zip`;
  const zipPath = path.join(outDir, zipName);
  const stagingDir = path.join(outDir, `.tmp-stage-${Date.now()}`);
  fs.mkdirSync(stagingDir, { recursive: true });
  const toPack = collectFiles(skillDir, [...EXCLUDE_FILES], true);
  for (const f of toPack) {
    const src = path.join(skillDir, f);
    const dst = path.join(stagingDir, f);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  runPs('Compress-Archive -Path "$s\\*" -DestinationPath $d -Force', { s: stagingDir, d: zipPath });
  fs.rmSync(stagingDir, { recursive: true, force: true });
  const sizeKB = (fs.statSync(zipPath).size / 1024).toFixed(1);
  console.log(`📦 ${zipName}  (${sizeKB} KB)`);

  // ── 5. Validate via temp extract ──
  const errors = [];
  const tmpDir = path.join(outDir, `.tmp-vld-${Date.now()}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    runPs('Expand-Archive -Path $z -DestinationPath $d -Force', { z: zipPath, d: tmpDir });

    // 5a. _meta.json
    const metaExtract = path.join(tmpDir, '_meta.json');
    if (!fs.existsSync(metaExtract)) {
      errors.push('包内缺少 _meta.json');
    } else {
      const zipMeta = JSON.parse(fs.readFileSync(metaExtract, 'utf-8'));
      if (zipMeta.slug !== fm.slug) errors.push(`包内 _meta.json slug (${zipMeta.slug}) 不匹配`);
      if (zipMeta.version !== fm.version) errors.push(`包内 _meta.json version (${zipMeta.version}) 不匹配`);
    }

    // 5b. SKILL.md
    const skillExtract = path.join(tmpDir, 'SKILL.md');
    if (!fs.existsSync(skillExtract)) {
      errors.push('包内缺少 SKILL.md');
    } else {
      const zipSlug = readFrontmatter(skillExtract).slug;
      if (zipSlug && zipSlug !== fm.slug) errors.push(`包内 SKILL.md slug (${zipSlug}) 不匹配`);
    }

    // 5c. File list
    const sourceFiles = collectFiles(skillDir, [...EXCLUDE_FILES]);
    const zipFiles = collectFiles(tmpDir, [], true);
    const missingInZip = sourceFiles.filter(f => !zipFiles.includes(f));
    const extraInZip = zipFiles.filter(e => !sourceFiles.includes(e) && e !== '_meta.json');
    if (missingInZip.length) errors.push(`包内缺少文件: ${missingInZip.join(', ')}`);
    if (extraInZip.length) errors.push(`包内多余文件: ${extraInZip.join(', ')}`);

    // 5d. agents/
    if (fs.existsSync(path.join(skillDir, 'agents'))) {
      const agentsInZip = zipFiles.filter(e => e.startsWith('agents/'));
      if (!agentsInZip.length) errors.push('源目录有 agents/ 但包内缺失');
    }

  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  if (errors.length) {
    console.error(`\n❌ 验证失败 (${errors.length}):`);
    for (const e of errors) console.error(`   • ${e}`);
    process.exit(1);
  }

  // ── 6. Report ──
  console.log(`\n✅ 验证通过 — ${zipName}`);
}

main();
