import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseEntries } from './lib/parse-entries.mjs';
import { scanCoveredPatternKeys, checkCoverage } from './lib/coverage.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const AGENTS = path.join(ROOT, 'AGENTS.md');


const SCOPE_KEYWORDS = {
  'cross-project': ['pi-', 'opc-', 'cross-project', 'ai-', 'tui-', 'conda-', 'skill-', 'changelog'],
  'opencode-self': ['opencode-self', 'opencode-self-improve', 'scaffold-', 'session-start', 'session-end', 'upstream-clone', 'install-failure', 'skill-sync'],
};

function suggestScope(entry) {
  const haystack = [entry.id, entry.title, entry.patternKey, entry.source].filter(Boolean).join(' ').toLowerCase();
  const scores = { 'project-specific': 0, 'cross-project': 0, 'opencode-self': 0 };
  for (const [scope, keywords] of Object.entries(SCOPE_KEYWORDS)) {
    for (const kw of keywords) {
      if (haystack.includes(kw)) scores[scope] += kw.length;
    }
  }
  if (scores['opencode-self'] >= scores['cross-project']) return 'opencode-self';
  if (scores['cross-project'] > 0) return 'cross-project';
  return 'project-specific';
}

function checkScope(entries) {
  const missing = entries.filter(e => !e.scope);
  if (!missing.length) return { ok: true, items: [] };
  return {
    ok: false,
    items: missing.map(e => ({ id: e.id, title: e.title, suggested: suggestScope(e) })),
  };
}

function checkIdDuplicates(entries) {
  const seen = {};
  const dups = [];
  for (const e of entries) {
    if (seen[e.id]) { dups.push({ id: e.id, first: seen[e.id].title, second: e.title }); }
    seen[e.id] = e;
  }
  return dups;
}

function checkPromotion(entries) {
  return entries
    .filter(e => (e.handled || 'pending') === 'pending' && (e.recurrence >= 2 || e.priority === 'high' || e.priority === 'critical'))
    .map(e => ({ id: e.id, title: e.title, priority: e.priority, recurrence: e.recurrence, handled: e.handled }));
}

function checkAutomation(entries) {
  return entries.filter(e => e.recurrence >= 3);
}

function checkQuota(entries) {
  const ps = entries.filter(e => e.scope === 'project-specific');
  const psOverLimit = ps.length > 25;

  const now = Date.now();
  const DAY = 86400000;
  const stale = entries.filter(e => {
    if (e.priority === 'high' || e.priority === 'critical' || e.recurrence >= 2) return false;
    if (e.status !== 'fixed' && e.status !== 'verified') return false;
    const logged = e.logged ? new Date(e.logged).getTime() : 0;
    if (!logged) return false;
    return (now - logged) > 30 * DAY;
  });

  return { count: ps.length, overLimit: psOverLimit, items: ps, staleCount: stale.length, staleItems: stale };
}

function loadAgentsCoreConstraints(content) {
  const tableStart = content.indexOf('| **去重**');
  if (tableStart < 0) return [];
  const tableEnd = content.indexOf('\n\n', tableStart);
  const table = content.slice(tableStart, tableEnd > tableStart ? tableEnd : tableStart + 2000);
  const constraints = [];
  for (const row of table.split('\n')) {
    const cells = row.match(/\|([^|]+)\|([^|]+)\|/);
    if (cells && cells[1].trim() !== '约束') constraints.push(cells[1].trim().replace(/\*\*/g, ''));
  }
  return constraints;
}


function main() {
  const learningsRaw = fs.readFileSync(LEARNINGS, 'utf-8');
  const agentsRaw = fs.readFileSync(AGENTS, 'utf-8');
  const entries = parseEntries(learningsRaw);
  const constraints = loadAgentsCoreConstraints(agentsRaw);

  const report = [];

  // ── Info ──
  report.push(`## LEARNINGS 维护报告`);
  report.push(`总条目数: **${entries.length}**`);
  report.push(``);
  report.push(`### Scope 分布`);
  report.push(`| Scope | 数量 |`);
  report.push(`|-------|------|`);
  for (const scope of ['cross-project', 'opencode-self', 'project-specific']) {
    const n = entries.filter(e => e.scope === scope).length;
    report.push(`| ${scope} | ${n} |`);
  }
  const missing = entries.filter(e => !e.scope).length;
  if (missing) report.push(`| **未标注** | **${missing}** ⚠️ |`);
  report.push(``);

  // ── Handled 分布 ──
  report.push(`### Handled 分布`);
  report.push(`| Handled | 数量 |`);
  report.push(`|---------|------|`);
  for (const h of ['pending', 'covered', 'embedded', 'no-action']) {
    const n = entries.filter(e => (e.handled || 'pending') === h).length;
    report.push(`| ${h} | ${n} |`);
  }
  const otherHandled = entries.filter(e => e.handled && !['pending', 'covered', 'embedded', 'no-action'].includes(e.handled));
  if (otherHandled.length) report.push(`| **其他** | **${otherHandled.length}** ⚠️ |`);
  report.push(``);

  // ── Check: Scope ──
  const scopeResult = checkScope(entries);
  if (!scopeResult.ok) {
    report.push(`### ⚠️ Scope 缺失 (${scopeResult.items.length})`);
    report.push(`| ID | 标题 | 建议 Scope |`);
    report.push(`|----|------|-----------|`);
    for (const item of scopeResult.items) {
      report.push(`| ${item.id} | ${item.title} | ${item.suggested} |`);
    }
    report.push(``);
  }

  // ── Check: Duplicates ──
  const dups = checkIdDuplicates(entries);
  if (dups.length) {
    report.push(`### ❌ ID 重复 (${dups.length})`);
    report.push(`| ID | 首次出现 | 二次出现 |`);
    report.push(`|----|---------|---------|`);
    for (const d of dups) report.push(`| ${d.id} | ${d.first} | ${d.second} |`);
    report.push(``);
  }

  // ── Check: Promotion ──
  const promote = checkPromotion(entries);
  const coveredKeys = scanCoveredPatternKeys(ROOT);
  const coverage = checkCoverage(promote, coveredKeys);
  report.push(`### ⬆ 晋升候选 (${coverage.total} 条)`);
  report.push(`已覆盖: **${coverage.covered}** 条 | 未覆盖: **${coverage.uncovered.length}** 条`);
  if (coverage.uncovered.length > 0) {
    report.push(`| ID | 标题 | Priority/Recurrence |`);
    report.push(`|----|------|--------------------|`);
    for (const p of coverage.uncovered) {
      report.push(`| ${p.id} | ${p.title} | ${p.priority}, R=${p.recurrence} |`);
    }
  }
  report.push(``);

  // ── Check: Automation ──
  const auto = checkAutomation(entries);
  if (auto.length) {
    report.push(`### 🚨 自动化预防候选 (${auto.length})`);
    report.push(`| ID | 标题 | Recurrence |`);
    report.push(`|----|------|-----------|`);
    for (const a of auto) report.push(`| ${a.id} | ${a.title} | ${a.recurrence} |`);
    report.push(``);
  }

  // ── Check: Quota ──
  const quota = checkQuota(entries);
  if (quota.overLimit) {
    report.push(`### 📦 project-specific 归档候选 (${quota.count} 条, 超限 ${quota.count - 25})`);
    report.push(`| ID | 标题 |`);
    report.push(`|----|------|`);
    for (const item of quota.items) report.push(`| ${item.id} | ${item.title} |`);
    report.push(``);
  }
  if (quota.staleCount > 0) {
    report.push(`### 📦 Status=fixed + >30 天 归档候选 (${quota.staleCount} 条)`);
    report.push(`| ID | 标题 | Scope |`);
    report.push(`|----|------|-------|`);
    for (const item of quota.staleItems) report.push(`| ${item.id} | ${item.title} | ${item.scope} |`);
    report.push(``);
  }

  // ── Summary ──
  const issues = [];
  if (!scopeResult.ok) issues.push(`${scopeResult.items.length} 条缺 Scope`);
  if (dups.length) issues.push(`${dups.length} 处 ID 重复`);
  if (coverage.uncovered.length > 0) issues.push(`${coverage.uncovered.length} 条待晋升`);
  if (auto.length) issues.push(`${auto.length} 条需自动化预防`);
  if (quota.overLimit) issues.push(`超限额 ${quota.count - 25} 条`);
  if (quota.staleCount > 0) issues.push(`${quota.staleCount} 条 fixed 超期`);
  report.push(issues.length ? `**待处理**: ${issues.join('、')}` : '**状态**: 全部正常 ✅');

  return report.join('\n');
}

const output = main();
console.log(output);
