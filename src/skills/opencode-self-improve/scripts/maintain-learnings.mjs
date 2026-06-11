import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const AGENTS = path.join(ROOT, 'AGENTS.md');

const ENTRY_RE = /^## \[(LRN-\d{8}-\d{3})\]\s*(.+)$/gm;
const FIELD_RE = /^\*\*(.+?)\*\*:\s*(.+)$/m;
const META_FIELD_RE = /^-\s*(.+?):\s*(.+)$/;

function parseEntries(content) {
  const entries = [];
  let match;
  while ((match = ENTRY_RE.exec(content)) !== null) {
    const id = match[1];
    const title = match[2].trim();
    const start = match.index;
    const nextEntry = content.indexOf('\n## [LRN-', start + match[0].length);
    const block = content.slice(start, nextEntry > start ? nextEntry : undefined);

    const lines = block.split('\n');
    let section = 'header';
    const entry = { id, title, header: {}, meta: {} };

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('### ')) { section = trimmed.replace('### ', '').toLowerCase(); continue; }
      if (!trimmed) continue;

      if (section === 'header') {
        const f = trimmed.match(FIELD_RE);
        if (f) entry.header[f[1]] = f[2].trim();
      }

      if (section === 'metadata') {
        const f = trimmed.match(META_FIELD_RE);
        if (f) entry.meta[f[1]] = f[2].trim();
      }
    }

    entry.scope = entry.header.Scope || entry.meta.Scope || null;
    entry.priority = entry.header.Priority || 'medium';
    entry.status = entry.header.Status || 'new';
    entry.recurrence = parseInt(entry.meta['Recurrence-Count'], 10) || 0;
    entry.patternKey = entry.meta['Pattern-Key'] || null;
    entry.source = entry.meta.Source || null;

    entries.push(entry);
  }
  return entries;
}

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
    .filter(e => e.recurrence >= 2 || e.priority === 'high')
    .map(e => ({ id: e.id, title: e.title, priority: e.priority, recurrence: e.recurrence }));
}

function checkAutomation(entries) {
  return entries.filter(e => e.recurrence >= 3);
}

function checkQuota(entries) {
  const ps = entries.filter(e => e.scope === 'project-specific');
  return { count: ps.length, overLimit: ps.length > 25, items: ps };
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

function coverageMap() {
  return {
    '斜杠命令': ['skill-slash-command', 'LRN-20260605-002', 'LRN-20260605-004'],
    '文档参照': ['ai-ignore-doc-referencing'],
    '何时使用即规则': ['when-to-use-is-rule'],
    '破坏确认': ['skill-sync-direction', 'scaffold-path-confirmation'],
    '数据展示': ['data-presentation-table', 'tui-session-commands-both-types'],
    'Scope 分类': ['pi-scope-classification'],
    '去重': ['pi-session-state-persist'],
    '修复优先于新增': [],
  };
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
  const covMap = coverageMap();
  const coveredIds = new Set();
  for (const patterns of Object.values(covMap)) {
    for (const pat of patterns) coveredIds.add(pat);
  }
  const uncovered = promote.filter(p => !coveredIds.has(p.patternKey) && !coveredIds.has(p.id));
  report.push(`### ⬆ 晋升候选 (${promote.length} 条)`);
  const coveredCount = promote.length - uncovered.length;
  report.push(`已覆盖: **${coveredCount}** 条 | 未覆盖: **${uncovered.length}** 条`);
  if (uncovered.length > 0) {
    report.push(`| ID | 标题 | Priority/Recurrence |`);
    report.push(`|----|------|--------------------|`);
    for (const p of uncovered) {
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
    report.push(`### 📦 archive 候选 (${quota.count} 条 project-specific, 超限 ${quota.count - 25})`);
    report.push(`| ID | 标题 |`);
    report.push(`|----|------|`);
    for (const item of quota.items) report.push(`| ${item.id} | ${item.title} |`);
    report.push(``);
  }

  // ── Summary ──
  const issues = [];
  if (!scopeResult.ok) issues.push(`${scopeResult.items.length} 条缺 Scope`);
  if (dups.length) issues.push(`${dups.length} 处 ID 重复`);
  if (uncovered.length > 0) issues.push(`${uncovered.length} 条待晋升`);
  if (auto.length) issues.push(`${auto.length} 条需自动化预防`);
  if (quota.overLimit) issues.push(`超限额 ${quota.count - 25} 条`);
  report.push(issues.length ? `**待处理**: ${issues.join('、')}` : '**状态**: 全部正常 ✅');

  return report.join('\n');
}

const output = main();
console.log(output);
