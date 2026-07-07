import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseEntries } from './lib/parse-entries.mjs';
import { scanCoveredPatternKeys, checkCoverage } from './lib/coverage.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const SESSION_STATE = path.join(ROOT, '.opencode/learnings/session-state.json');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const SKILL_BANK = path.join(__dirname, '../references/skill-bank.json');
const CHANGESETS_DIR = path.join(ROOT, '.opencode/.tmp/designer-changesets');
const SNAPSHOT_DIR = path.join(ROOT, '.opencode/.tmp/designer-snaps');
const LOCK_FILE = path.join(ROOT, '.opencode/.tmp/session-state.lock');

const CHANGESET_TYPES = ['reference-update', 'policy-update', 'config-update', 'new-skill', 'code-proposal'];
const CHANGESET_STATES = ['proposed', 'approved', 'applied', 'rejected'];
const RISK_LEVELS = {
  'code-proposal': 'none',
  'reference-update': 'medium',
  'policy-update': 'medium',
  'config-update': 'medium',
  'new-skill': 'low',
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readSessionState() {
  if (!fs.existsSync(SESSION_STATE)) return null;
  const raw = fs.readFileSync(SESSION_STATE, 'utf-8');
  try { return JSON.parse(raw); } catch { return null; }
}

function writeSessionState(state) {
  acquireLock();
  try {
    fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
  } finally {
    releaseLock();
  }
}

function acquireLock() {
  const maxRetries = 5;
  for (let i = 0; i < maxRetries; i++) {
    if (!fs.existsSync(LOCK_FILE)) {
      fs.writeFileSync(LOCK_FILE, String(Date.now()));
      return;
    }
    const mtime = fs.statSync(LOCK_FILE).mtimeMs;
    if (Date.now() - mtime > 30_000) {
      fs.writeFileSync(LOCK_FILE, String(Date.now()));
      return;
    }
    if (i < maxRetries - 1) {
      sleepSync(200);
    }
  }
  throw new Error('Session-state lock acquisition failed after ' + maxRetries + ' retries');
}

function sleepSync(ms) {
  if (typeof Bun !== 'undefined') { Bun.sleepSync(ms); return; }
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function releaseLock() {
  try { if (fs.existsSync(LOCK_FILE)) fs.unlinkSync(LOCK_FILE); } catch { /* ignore */ }
}

function readLearnings() {
  if (!fs.existsSync(LEARNINGS)) return '';
  return fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
}

function readSkillBank() {
  if (!fs.existsSync(SKILL_BANK)) return null;
  try { return JSON.parse(fs.readFileSync(SKILL_BANK, 'utf-8')); } catch { return null; }
}

function ensureDirs() {
  if (!fs.existsSync(CHANGESETS_DIR)) fs.mkdirSync(CHANGESETS_DIR, { recursive: true });
  if (!fs.existsSync(SNAPSHOT_DIR)) fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
}

function getTimestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

// ─── Bootstrap: seed existing learnings into hardCaseBuffer ───

function bootstrap() {
  const state = readSessionState();
  if (!state) {
    console.error('session-state.json not found');
    process.exit(1);
  }
  if (state.bootstrapped) {
    console.log('已 Bootstrapped，跳过。');
    return;
  }

  const content = readLearnings();
  if (!content) {
    console.log('LEARNINGS.md 为空，无法 Bootstrap。');
    state.bootstrapped = true;
    state.lastUpdate = new Date().toISOString();
    writeSessionState(state);
    return;
  }

  const entries = parseEntries(content).map(e => ({ ...e, scope: e.scope || 'project-specific' }));
  if (!state.hardCaseBuffer) state.hardCaseBuffer = [];

  const existingPatterns = new Set(state.hardCaseBuffer.map(h => h.pattern));

  let seeded = 0;
  for (const e of entries) {
    if (existingPatterns.has(e.patternKey)) continue;

    if (e.status === 'new' && (e.recurrence || 0) >= 2) {
      state.hardCaseBuffer.push({
        type: 'recurrent-learning',
        source: e.id,
        pattern: e.title,
        category: categorizeEntry(e),
        severity: 4.0 * Math.pow(2, -daysSinceLog(e.logged) / 7),
        confidence: 0.7,
        firstSeen: e.logged || today(),
        lastSeen: e.logged || today(),
        recurrence: e.recurrence || 2,
        resolved: false,
        designerVersion: null,
      });
      existingPatterns.add(e.patternKey);
      seeded++;
    } else if ((e.handled || 'pending') === 'pending' && e.priority === 'high') {
      state.hardCaseBuffer.push({
        type: 'pending-high',
        source: e.id,
        pattern: e.title,
        category: categorizeEntry(e),
        severity: 3.0 * Math.pow(2, -daysSinceLog(e.logged) / 7),
        confidence: 0.7,
        firstSeen: e.logged || today(),
        lastSeen: e.logged || today(),
        recurrence: 1,
        resolved: false,
        designerVersion: null,
      });
      existingPatterns.add(e.patternKey);
      seeded++;
    } else if ((e.handled || 'pending') === 'pending' && (e.recurrence || 0) >= 3) {
      state.hardCaseBuffer.push({
        type: 'recurrent-learning',
        source: e.id,
        pattern: e.title,
        category: categorizeEntry(e),
        severity: 5.0 * Math.pow(2, -daysSinceLog(e.logged) / 7),
        confidence: 0.7,
        firstSeen: e.logged || today(),
        lastSeen: e.logged || today(),
        recurrence: e.recurrence || 3,
        resolved: false,
        designerVersion: null,
      });
      existingPatterns.add(e.patternKey);
      seeded++;
    }
  }
  state.bootstrapped = true;
  state.lastUpdate = new Date().toISOString();
  writeSessionState(state);
  console.log(`Bootstrap 完成：种子化了 ${seeded} 条存量 learnings 到 hardCaseBuffer。`);
}

function categorizeEntry(e) {
  if (e.relatedFiles && e.relatedFiles.includes('learnings.mjs')) return 'record-gap';
  if (e.relatedFiles && e.relatedFiles.includes('maintain-learnings')) return 'audit-failure';
  if ((e.patternKey || '').includes('recall')) return 'recall-miss';
  if ((e.patternKey || '').includes('archive')) return 'archive-blocked';
  return 'status-stuck';
}

function daysSinceLog(logged) {
  if (!logged) return 30;
  const d = new Date(logged);
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

// ─── Collect hard cases and cluster (Tier 1 deterministic) ───

function collect(dryRun, limit = 20) {
  const state = readSessionState();
  if (!state) {
    console.error('session-state.json not found');
    process.exit(1);
  }
  const buffer = (state.hardCaseBuffer || []).filter(
    h => h.confidence >= 0.6 && !h.resolved
  );

  if (!buffer.length) {
    console.log('Hard-case buffer 为空。');
    return { clusters: [], total: 0, bufferCount: 0 };
  }

  // Sort by severity descending, take top N
  const sorted = buffer.sort((a, b) => b.severity - a.severity);
  const top = sorted.slice(0, limit);

  // Tier 1: group by category, then by Pattern-Key prefix
  const byCategory = {};
  for (const item of top) {
    const cat = item.category || 'uncategorized';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(item);
  }

  const clusters = [];
  let clusterId = 0;
  for (const [category, items] of Object.entries(byCategory)) {
    const byPrefix = {};
    for (const item of items) {
      const pattern = item.pattern || '';
      const prefix = pattern.split(/[-_/\s]/)[0].toLowerCase() || '(no-prefix)';
      if (!byPrefix[prefix]) byPrefix[prefix] = [];
      byPrefix[prefix].push(item);
    }

    for (const [prefix, group] of Object.entries(byPrefix)) {
      const best = group.sort((a, b) => b.severity - a.severity)[0];
      clusters.push({
        id: clusterId++,
        category,
        prefix,
        size: group.length,
        needsLlmMerge: group.length > 3,
        representative: best,
        allPatterns: group.map(g => g.pattern),
      });
    }
  }

  // Sort clusters by representative severity descending
  clusters.sort((a, b) => b.representative.severity - a.representative.severity);

  const result = {
    bufferCount: buffer.length,
    totalAnalyzed: top.length,
    clusterCount: clusters.length,
    clusters,
    timestamp: new Date().toISOString(),
  };

  const checked = checkEscapeHatch(state);
  if (checked) result.escapeHatchTriggered = true;

  if (dryRun) {
    console.log('DRY-RUN — 聚类结果预览：');
  }

  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  return result;
}

function checkEscapeHatch(state) {
  const cs = state.consecutiveBrokenSessions || 0;
  if (cs >= 3) {
    console.log(`[逃生舱] 连续 ${cs} 个 session 无产出，强制触发 Designer。`);
    return true;
  }
  return false;
}

// ─── Changeset management ───

function loadChangeset(id) {
  const fp = path.join(CHANGESETS_DIR, `${id}.json`);
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf-8')); } catch { return null; }
}

function saveChangeset(changeset) {
  ensureDirs();
  const fp = path.join(CHANGESETS_DIR, `${changeset.id}.json`);
  fs.writeFileSync(fp, JSON.stringify(changeset, null, 2) + '\n');
}

function listChangesets() {
  ensureDirs();
  const files = fs.readdirSync(CHANGESETS_DIR).filter(f => f.endsWith('.json'));
  const sets = [];
  for (const f of files) {
    try {
      const content = JSON.parse(fs.readFileSync(path.join(CHANGESETS_DIR, f), 'utf-8'));
      sets.push({
        id: content.id,
        type: content.type,
        risk: RISK_LEVELS[content.type] || 'unknown',
        state: content.state,
        description: content.description,
        target: content.targetFile,
        timestamp: content.timestamp,
      });
    } catch {
      sets.push({
        id: `broken-${f.replace('.json', '')}`,
        type: 'unknown',
        risk: 'unknown',
        state: 'broken',
        description: `(JSON parse failed: ${f})`,
        target: null,
        timestamp: null,
      });
    }
  }
  return sets;
}

function propose(changesetJson) {
  const cs = typeof changesetJson === 'string' ? JSON.parse(changesetJson) : changesetJson;
  if (!cs.type || !CHANGESET_TYPES.includes(cs.type)) {
    console.error(`无效 changeset type: ${cs.type}（有效值: ${CHANGESET_TYPES.join(', ')}）`);
    process.exit(1);
  }
  cs.id = `dc-${getTimestamp()}`;
  cs.state = 'proposed';
  cs.risk = RISK_LEVELS[cs.type] || 'unknown';
  cs.timestamp = new Date().toISOString();
  cs.coupled = cs.coupled || false;
  // Validate targetFile for declarative types
  if (cs.type !== 'code-proposal' && cs.type !== 'new-skill') {
    if (!cs.targetFile) {
      console.error('declarative change 必须指定 targetFile');
      process.exit(1);
    }
    if (!cs.oldContent && !cs.newContent) {
      console.error('declarative change 必须包含 oldContent 和 newContent');
      process.exit(1);
    }
  }
  saveChangeset(cs);
  console.log(`Changeset ${cs.id} created (state: proposed, risk: ${cs.risk}).`);
  return cs;
}

function review() {
  const sets = listChangesets();
  if (!sets.length) {
    console.log('No changesets.');
    return;
  }
  for (const s of sets) {
    console.log(`[${s.id}] ${s.type} → ${s.target || 'N/A'} | risk: ${s.risk} | state: ${s.state}`);
    if (s.description) console.log(`  ${s.description}`);
  }
}

function approve(id) {
  const cs = loadChangeset(id);
  if (!cs) { console.error(`Changeset ${id} not found.`); process.exit(1); }
  if (cs.state !== 'proposed') { console.error(`Changeset ${id} is in state ${cs.state}, not proposed.`); process.exit(1); }
  cs.state = 'approved';
  cs.approvedAt = new Date().toISOString();
  saveChangeset(cs);
  console.log(`Changeset ${id} approved.`);
}

function approveAll(riskLevel) {
  const sets = listChangesets().filter(s => s.state === 'proposed' && s.risk === riskLevel);
  if (!sets.length) { console.log(`No proposed ${riskLevel}-risk changesets.`); return; }
  for (const s of sets) approve(s.id);
  console.log(`Approved ${sets.length} ${riskLevel}-risk changesets.`);
}

function applyOne(id) {
  const cs = loadChangeset(id);
  if (!cs) { console.error(`Changeset ${id} not found.`); process.exit(1); }
  if (cs.state !== 'approved' && cs.state !== 'proposed') {
    console.error(`Changeset ${id} is in state ${cs.state}, must be proposed or approved.`);
    process.exit(1);
  }
  if (cs.type === 'code-proposal') {
    console.error(`code-proposal changesets cannot be auto-applied. Review and implement manually.`);
    process.exit(1);
  }
  if (cs.type === 'new-skill') {
    console.log(`New skill proposals not yet supported for auto-apply. Manual creation needed.`);
    process.exit(1);
  }

  // Path whitelist: only allow writes to approved locations
  const ALLOWED_PREFIXES = [
    '.opencode/skills/',
    '.opencode/commands/',
    '.opencode/agents/',
    '.opencode/learnings/',
    'AGENTS.md',
    '.opencode/opencode.json',
    '.opencode/opencode.jsonc',
  ];
  const normalizedTarget = cs.targetFile.replace(/\\/g, '/');
  const allowed = ALLOWED_PREFIXES.some(p => normalizedTarget === p || normalizedTarget.startsWith(p));
  if (!allowed) {
    console.error(`Target file not in whitelist: ${cs.targetFile}\n允许的前缀: ${ALLOWED_PREFIXES.join(', ')}`);
    process.exit(1);
  }

  const targetPath = path.resolve(ROOT, cs.targetFile);
  if (!fs.existsSync(targetPath)) {
    console.error(`Target file not found: ${targetPath}`);
    process.exit(1);
  }

  // Snapshot before apply
  const snapDir = path.join(SNAPSHOT_DIR, cs.id);
  if (!fs.existsSync(snapDir)) fs.mkdirSync(snapDir, { recursive: true });
  fs.copyFileSync(targetPath, path.join(snapDir, path.basename(cs.targetFile)));

  // Apply change
  const content = fs.readFileSync(targetPath, 'utf-8').replace(/\r\n/g, '\n');
  if (cs.oldContent && cs.newContent) {
    const matches = [...content.matchAll(new RegExp(escapeRegex(cs.oldContent), 'g'))];
    if (matches.length === 0) {
      console.error('oldContent 未在目标文件中找到匹配，apply 中止。');
      process.exit(1);
    }
    if (matches.length > 1) {
      console.error(`oldContent 在目标文件中匹配 ${matches.length} 次（期望唯一匹配），apply 中止。`);
      process.exit(1);
    }
    const newContent = content.replace(cs.oldContent, cs.newContent);
    if (newContent === content) {
      console.error('oldContent 替换失败，apply 中止。');
      process.exit(1);
    }
    fs.writeFileSync(targetPath, newContent.replace(/\n/g, '\r\n'));
  }

  // Level 1 immediate verify
  const verifyResult = level1Verify(targetPath, cs.type);
  if (!verifyResult.ok) {
    console.error(`Level 1 验证失败: ${verifyResult.error}。正在回滚……`);
    fs.copyFileSync(path.join(snapDir, path.basename(cs.targetFile)), targetPath);
    process.exit(1);
  }

  cs.state = 'applied';
  cs.appliedAt = new Date().toISOString();
  cs.snapshotDir = snapDir;
  saveChangeset(cs);

  // Record in session-state
  const state = readSessionState();
  if (state) {
    if (!state.designerRuns) state.designerRuns = [];
    state.designerRuns.push({
      changesetId: cs.id,
      type: cs.type,
      target: cs.targetFile,
      appliedAt: cs.appliedAt,
      designerVersion: state.designerRuns.length + 1,
    });
    state.lastUpdate = new Date().toISOString();
    writeSessionState(state);
  }

  console.log(`Changeset ${cs.id} applied. Snapshot: ${snapDir}`);
}

function level1Verify(targetPath, type) {
  const ext = path.extname(targetPath).toLowerCase();
  if (ext === '.json') {
    try {
      const content = fs.readFileSync(targetPath, 'utf-8');
      JSON.parse(content);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: `JSON parse error: ${e.message}` };
    }
  }
  if (ext === '.md') {
    // Check if file is readable and non-empty
    try {
      const content = fs.readFileSync(targetPath, 'utf-8');
      if (!content.trim()) return { ok: false, error: 'File is empty after apply' };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: `Read error: ${e.message}` };
    }
  }
  return { ok: true };
}

function rejectOne(id, reason) {
  const cs = loadChangeset(id);
  if (!cs) { console.error(`Changeset ${id} not found.`); process.exit(1); }
  if (cs.state !== 'proposed') {
    console.error(`Changeset ${id} is in state ${cs.state}, can only reject proposed.`);
    process.exit(1);
  }
  cs.state = 'rejected';
  cs.rejectedAt = new Date().toISOString();
  cs.rejectReason = reason || '(no reason)';
  saveChangeset(cs);

  // Record in skill-bank evolution
  const sb = readSkillBank();
  if (sb && cs.targetSkill) {
    const skill = sb.skills.find(s => s.id === cs.targetSkill);
    if (skill) {
      skill.evolution.push({
        date: today(),
        change: cs.description || 'Proposed (rejected)',
        wasProposed: true,
        rejected: true,
        rejectReason: cs.rejectReason,
      });
      fs.writeFileSync(SKILL_BANK, JSON.stringify(sb, null, 2) + '\n');
    }
  }

  console.log(`Changeset ${id} rejected: ${cs.rejectReason}`);
}

function rollbackCS(id) {
  const cs = loadChangeset(id);
  if (!cs) { console.error(`Changeset ${id} not found.`); process.exit(1); }
  if (cs.state !== 'applied') {
    console.error(`Changeset ${id} is in state ${cs.state}, can only rollback applied.`);
    process.exit(1);
  }
  if (!cs.snapshotDir || !fs.existsSync(cs.snapshotDir)) {
    console.error(`Snapshot not found for ${id}. Cannot rollback.`);
    process.exit(1);
  }
  if (cs.type === 'code-proposal' || cs.type === 'new-skill') {
    console.error(`${cs.type} cannot be rolled back (no file was modified).`);
    process.exit(1);
  }

  const targetPath = path.resolve(ROOT, cs.targetFile);
  const snapFile = path.join(cs.snapshotDir, path.basename(cs.targetFile));
  fs.copyFileSync(snapFile, targetPath);

  cs.state = 'rolled-back';
  cs.rolledBackAt = new Date().toISOString();
  saveChangeset(cs);
  console.log(`Changeset ${id} rolled back from snapshot.`);
}

// ─── Verification ───

function verify() {
  const state = readSessionState();
  if (!state) { console.error('session-state.json not found'); process.exit(1); }

  const metrics = state.skillMetrics || {};
  const runs = state.designerRuns || [];
  const applied = runs.filter(r => {
    const cs = loadChangeset(r.changesetId);
    return cs && cs.state === 'applied';
  });

  if (!applied.length) {
    console.log('No applied changesets to verify.');
    return;
  }

  const results = [];
  for (const run of applied) {
    const cs = loadChangeset(run.changesetId);
    const skill = cs?.targetSkill;
    const metric = skill ? metrics[skill] : null;

    const result = {
      changesetId: run.changesetId,
      targetSkill: skill,
    };

    if (metric) {
      result.invocations = metric.invocations;
      result.hardCases = metric.hardCases;
      result.ratio = metric.invocations > 0
        ? (metric.hardCases / metric.invocations).toFixed(3)
        : 'N/A';
      result.suggestion = 'pending more data';
    } else {
      result.invocations = 0;
      result.hardCases = 0;
      result.ratio = 'N/A (no metrics)';
      result.suggestion = 'waiting for metrics';
    }

    results.push(result);
  }

  process.stdout.write(JSON.stringify(results, null, 2) + '\n');
}

// ─── Report current state ───

function report() {
  const state = readSessionState();
  if (!state) { console.error('session-state.json not found'); process.exit(1); }

  const buffer = state.hardCaseBuffer || [];
  const unresolved = buffer.filter(h => !h.resolved && h.confidence >= 0.6);

  console.log('Designer 状态报告：');
  console.log(`  Bootstrapped: ${state.bootstrapped ? 'yes' : 'no'}`);
  console.log(`  Hard-case buffer: ${buffer.length} 条 (${unresolved.length} 未解决)`);
  console.log(`  Consecutive broken sessions: ${state.consecutiveBrokenSessions || 0}`);
  console.log(`  Designer runs: ${(state.designerRuns || []).length}`);

  const metrics = state.skillMetrics || {};
  if (Object.keys(metrics).length) {
    console.log('  Skill Metrics:');
    for (const [skill, m] of Object.entries(metrics)) {
      const ratio = m.invocations > 0 ? (m.hardCases / m.invocations).toFixed(3) : 'N/A';
      console.log(`    ${skill}: ${m.invocations} calls, ${m.hardCases} hard cases (ratio: ${ratio})`);
    }
  }

  const sets = listChangesets();
  const applied = sets.filter(s => s.state === 'applied');
  console.log(`  Changesets: ${sets.length} total, ${applied.length} applied`);
}

// ─── Main ───

function main() {
  const subcommand = process.argv[2];

  if (!subcommand || subcommand === '--help' || subcommand === 'help') {
    console.log(`用法:
  node designer.mjs --bootstrap                 ← 种子化存量 learnings 到 hardCaseBuffer
  node designer.mjs --collect                   ← 收集 + 聚类 hard case，输出 JSON
  node designer.mjs --collect --dry-run          ← 预览模式
  node designer.mjs --collect --limit 50         ← 自定义分析数量 (默认20)
  node designer.mjs --propose <changeset.json>   ← 提交 changeset (需传入文件路径)
  node designer.mjs --review                     ← 列出所有 changesets
  node designer.mjs --approve <id>               ← 审批单个 changeset
  node designer.mjs --approve-all medium          ← 批量通过中风险 changesets
  node designer.mjs --apply <id>                  ← 应用单个 changeset + snapshot
  node designer.mjs --reject <id> <理由>          ← 拒绝 changeset
  node designer.mjs --rollback <change-id>        ← 紧急回滚
  node designer.mjs --verify                      ← 运行验证（输出指标）
  node designer.mjs --report                      ← 完整状态报告`);
    return;
  }

  if (subcommand === '--bootstrap') {
    bootstrap();
    return;
  }

  if (subcommand === '--collect') {
    const dryRun = process.argv.includes('--dry-run');
    const limitIdx = process.argv.indexOf('--limit');
    const limit = limitIdx >= 0 ? parseInt(process.argv[limitIdx + 1]) || 20 : 20;
    collect(dryRun, limit);
    return;
  }

  if (subcommand === '--propose') {
    const inputFile = process.argv[3];
    if (!inputFile) { console.error('--propose requires a changeset JSON file path or --stdin'); process.exit(1); }
    const raw = fs.readFileSync(inputFile, 'utf-8');
    propose(raw);
    return;
  }

  if (subcommand === '--review') {
    review();
    return;
  }

  if (subcommand === '--approve') {
    const id = process.argv[3];
    if (!id) { console.error('--approve <id> required'); process.exit(1); }
    approve(id);
    return;
  }

  if (subcommand === '--approve-all') {
    const risk = process.argv[3];
    if (!risk) { console.error('--approve-all <risk-level> required (low/medium)'); process.exit(1); }
    approveAll(risk);
    return;
  }

  if (subcommand === '--apply') {
    const id = process.argv[3];
    if (!id) { console.error('--apply <id> required'); process.exit(1); }
    applyOne(id);
    return;
  }

  if (subcommand === '--reject') {
    const id = process.argv[3];
    const reason = process.argv.slice(4).join(' ');
    if (!id) { console.error('--reject <id> <reason> required'); process.exit(1); }
    rejectOne(id, reason);
    return;
  }

  if (subcommand === '--rollback') {
    const id = process.argv[3];
    if (!id) { console.error('--rollback <change-id> required'); process.exit(1); }
    rollbackCS(id);
    return;
  }

  if (subcommand === '--verify') {
    verify();
    return;
  }

  if (subcommand === '--report') {
    report();
    return;
  }

  console.error(`Unknown subcommand: ${subcommand}`);
  process.exit(1);
}



try { await main(); } catch(e) { console.error(e.message); process.exit(1); }
