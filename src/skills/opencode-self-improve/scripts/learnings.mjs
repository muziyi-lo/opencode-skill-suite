import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const ARCHIVED = path.join(ROOT, '.opencode/learnings/ARCHIVED_LEARNINGS.md');
const SESSION_STATE = path.join(ROOT, '.opencode/learnings/session-state.json');

const ENTRY_RE = /^## \[(LRN-\d{8}-\d{3})\]\s*(.+)$/gm;
// Handle both **bold**: and - list: formats
const PATTERN_KEY_RE = /^(?:\*\*Pattern-Key\*\*|- Pattern-Key):\s*(.+)$/m;
const RECURRENCE_RE = /^(?:\*\*Recurrence-Count\*\*|- Recurrence-Count):\s*(\d+)$/m;
const PRIORITY_RE = /^(?:\*\*Priority\*\*|- Priority):\s*(.+)$/m;
const STATUS_RE = /^(?:\*\*Status\*\*|- Status):\s*(.+)$/m;
const SCOPE_RE = /^(?:\*\*Scope\*\*|- Scope):\s*(.+)$/m;
const LOGGED_RE = /^(?:\*\*Logged\*\*|- Logged):\s*(\d{4}-\d{2}-\d{2})/m;
const RELATED_FILES_RE = /^- Related Files:\s*(.+)$/m;

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayCompact() { return today().replace(/-/g, ''); }

function daysSince(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now - d) / 86400000);
}

function nextId(content) {
  const prefix = `LRN-${todayCompact()}-`;
  const ids = [];
  const re = /LRN-\d{8}-(\d{3})/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    if (m[0].startsWith(`LRN-${todayCompact()}-`)) ids.push(parseInt(m[1], 10));
  }
  const seq = ids.length ? Math.max(...ids) + 1 : 1;
  return prefix + String(seq).padStart(3, '0');
}

function findExistingByPatternKey(content, patternKey) {
  if (!patternKey) return null;
  const entries = parseAllEntries(content);
  for (const e of entries) {
    if (e.patternKey === patternKey) return e;
  }
  return null;
}

function parseAllEntries(content) {
  const entries = [];
  let match;
  ENTRY_RE.lastIndex = 0;
  while ((match = ENTRY_RE.exec(content)) !== null) {
    const id = match[1];
    const title = match[2].trim();
    const start = match.index;
    const nextIdx = content.indexOf('\n## [', start + match[0].length);
    const block = content.slice(start, nextIdx > start ? nextIdx : undefined);
    const pkMatch = block.match(PATTERN_KEY_RE);
    const rcMatch = block.match(RECURRENCE_RE);
    const prMatch = block.match(PRIORITY_RE);
    const stMatch = block.match(STATUS_RE);
    const scMatch = block.match(SCOPE_RE);
    const lgMatch = block.match(LOGGED_RE);
    const rfMatch = block.match(RELATED_FILES_RE);
    entries.push({
      id, title, block, start,
      end: nextIdx > start ? nextIdx : content.length,
      patternKey: pkMatch ? pkMatch[1].trim() : null,
      recurrence: rcMatch ? parseInt(rcMatch[1], 10) : 0,
      priority: prMatch ? prMatch[1].trim().toLowerCase() : 'medium',
      status: stMatch ? stMatch[1].trim().toLowerCase() : 'new',
      scope: scMatch ? scMatch[1].trim().toLowerCase() : 'project-specific',
      logged: lgMatch ? lgMatch[1] : null,
      relatedFiles: rfMatch ? rfMatch[1].trim() : null,
    });
  }
  return entries;
}

function incrementRecurrence(content, existing) {
  const oldRecur = `**Recurrence-Count**: ${existing.recurrence}`;
  const newRecur = `**Recurrence-Count**: ${existing.recurrence + 1}`;
  const updated = content.slice(0, existing.start)
    + existing.block.replace(oldRecur, newRecur)
      .replace(/^\*\*Status\*\*:\s*(resolved|fixed)$/m, '**Status**: recurrent')
    + content.slice(existing.end);
  return updated;
}

function formatEntry(id, data) {
  const lines = [];
  lines.push(`## [${id}] ${data.title}`);
  lines.push('');
  lines.push(`**Logged**: ${today()}`);
  lines.push(`**Priority**: ${data.priority || 'medium'}`);
  lines.push(`**Status**: ${data.status || 'new'}`);
  lines.push(`**Scope**: ${data.scope || 'project-specific'}`);
  lines.push(`**Pattern-Key**: ${data.patternKey}`);
  lines.push(`**Recurrence-Count**: 1`);
  lines.push('');
  lines.push('### Summary');
  lines.push('');
  lines.push(data.summary);
  lines.push('');
  if (data.details) {
    lines.push('### Details');
    lines.push('');
    lines.push(data.details);
    lines.push('');
  }
  if (data.suggestedAction) {
    lines.push('### Suggested Action');
    lines.push('');
    lines.push(data.suggestedAction);
    lines.push('');
  }
  lines.push('### Metadata');
  lines.push('');
  lines.push(`- Source: ${data.source || 'analysis'}`);
  lines.push(`- Scope: ${data.scope || 'project-specific'}`);
  if (data.relatedFiles) lines.push(`- Related Files: ${data.relatedFiles}`);
  lines.push('- See Also:');
  return lines.join('\n');
}

function updateSessionState(id, title) {
  if (!fs.existsSync(SESSION_STATE)) return;
  const raw = fs.readFileSync(SESSION_STATE, 'utf-8');
  let state;
  try { state = JSON.parse(raw); } catch { return; }
  if (!state.activeLearnings.includes(id)) {
    state.activeLearnings.push(id);
  }
  state.lastTopic = title;
  fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
}

function determineRoute(entry) {
  const rf = entry.relatedFiles || '';
  if (!rf) return { type: 'cross-domain', target: 'AGENTS.md（grep 确认是否已覆盖）' };

  const skillMatch = rf.match(/\.opencode\/skills\/([^/]+)/);
  if (skillMatch) {
    const skillName = skillMatch[1];
    if (skillName.includes('opencode-skill-installer')) return { type: 'skill', target: `opencode-skill-installer/SKILL.md 常见陷阱表` };
    if (skillName.includes('opencode-self-improve')) return { type: 'skill', target: `opencode-self-improve/SKILL.md 常见陷阱表` };
    if (skillName.includes('opencode-creator')) return { type: 'skill', target: `opencode-creator/SKILL.md 常见陷阱表` };
    if (skillName.includes('doc-importer')) return { type: 'skill', target: `doc-importer/SKILL.md 常见陷阱表` };
    if (skillName.includes('doc-literacy')) return { type: 'skill', target: `doc-literacy/SKILL.md 常见陷阱表` };
    if (skillName.includes('scaffold')) return { type: 'skill', target: `scaffold/SKILL.md 常见陷阱表` };
    if (skillName.includes('opencode-skill-packager')) return { type: 'skill', target: `opencode-skill-packager/SKILL.md 常见陷阱表` };
    return { type: 'skill', target: `${skillName}/SKILL.md 常见陷阱表` };
  }

  const agentMatch = rf.match(/\.opencode\/agents\/([^/]+\.md)/);
  if (agentMatch) return { type: 'agent', target: `.opencode/agents/${agentMatch[1]}` };

  const cmdMatch = rf.match(/\.opencode\/commands\/([^/]+\.md)/);
  if (cmdMatch) return { type: 'command', target: `.opencode/commands/${cmdMatch[1]}` };

  return { type: 'cross-domain', target: 'AGENTS.md（grep 确认是否已覆盖）' };
}

function checkPromotions(content) {
  const entries = parseAllEntries(content);
  const promotions = [];
  for (const e of entries) {
    const needsPromotion = e.recurrence >= 2 || e.priority === 'high';
    if (!needsPromotion) continue;
    const route = determineRoute(e);
    promotions.push({
      id: e.id,
      patternKey: e.patternKey,
      title: e.title,
      reason: e.recurrence >= 2 ? `Recurrence=${e.recurrence}` : 'Priority=high',
      route: route,
    });
  }
  return promotions;
}

function checkArchive(content) {
  const entries = parseAllEntries(content);
  const projectSpecific = entries.filter(e => e.scope === 'project-specific');
  const projectSpecificCount = projectSpecific.length;

  const archivable = [];
  for (const e of entries) {
    if (e.priority === 'high') continue;
    if (e.recurrence >= 2) continue;
    if (e.status !== 'fixed' && e.status !== 'resolved') continue;
    if (!e.logged) continue;
    const days = daysSince(e.logged);
    if (days >= 30) {
      archivable.push({ id: e.id, title: e.title, logged: e.logged, daysSinceLogged: days });
    }
  }

  return {
    triggered: projectSpecificCount >= 25 || archivable.length > 0,
    projectSpecificCount,
    archivable,
  };
}

function processEntries(dataArray) {
  let content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
  const results = { added: [], updated: [] };

  for (const data of dataArray) {
    if (!data.title || !data.patternKey || !data.scope || !data.summary) {
      results.added.push({ title: data.title || '(untitled)', error: '缺少必填字段: title, patternKey, scope, summary', action: 'skipped' });
      continue;
    }

    const existing = findExistingByPatternKey(content, data.patternKey);
    if (existing) {
      content = incrementRecurrence(content, existing);
      results.updated.push({ id: existing.id, title: existing.title, recurrence: existing.recurrence + 1, action: 'incremented' });
    } else {
      const id = nextId(content);
      const entry = formatEntry(id, data);
      content = content.trimEnd() + '\n\n' + entry + '\n';
      results.added.push({ id, title: data.title, action: 'created' });
      updateSessionState(id, data.title);
    }
  }

  fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));

  return results;
}

// ---------- Recall: Pattern-Key prefix + keyword grep ----------

const PREFIX_ALIASES = {
  'install': 'installer',
};

function normalizePrefix(pk) {
  const prefix = pk.split('-')[0].toLowerCase();
  return PREFIX_ALIASES[prefix] || prefix;
}

function recallByTask(task, limit = 8) {
  const content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
  const entries = parseAllEntries(content);
  const taskLower = task.toLowerCase();

  // Support both English (space-separated) and CJK (bigram-based) matching
  const engWords = taskLower.split(/\s+/).filter(w => w.length > 1);
  // Extract CJK bigrams (2-char overlapping windows) for Chinese matching
  function cjkBigrams(s) {
    const bigrams = [];
    for (let i = 1; i < s.length; i++) {
      const ch = s[i];
      if (ch >= '\u4e00' && ch <= '\u9fff' && s[i-1] >= '\u4e00') {
        bigrams.push(s.slice(i-1, i + 1));
      }
    }
    return [...new Set(bigrams)];
  }
  const cjkGrams = cjkBigrams(taskLower);
  const taskWords = [...engWords, ...cjkGrams];

  const scored = [];

  for (const e of entries) {
    if (!e.patternKey) continue;
    const pkPrefix = normalizePrefix(e.patternKey);
    const titleLower = e.title.toLowerCase();

    // Extract summary from the parsed entry block
    const summaryMatch = e.block.match(/^### Summary\n([\s\S]*?)\n\n(?:###|$)/m);
    const summary = summaryMatch ? summaryMatch[1].trim() : '';

    let score = 0;
    let matchType = null;

    // Level 1: Pattern-Key prefix matches a task word (exact prefix)
    for (const w of taskWords) {
      if (pkPrefix === w) {
        score = Math.max(score, 0.9);
        matchType = 'prefix';
        break;
      }
    }

    // Level 2: Pattern-Key contains task word as substring
    if (score < 0.9) {
      for (const w of taskWords) {
        if (e.patternKey.toLowerCase().includes(w)) {
          score = Math.max(score, 0.7);
          matchType = 'key-match';
          break;
        }
      }
    }

    // Level 3: Title contains task word
    if (score < 0.7) {
      for (const w of taskWords) {
        if (titleLower.includes(w)) {
          score = Math.max(score, 0.5);
          matchType = 'title';
          break;
        }
      }
    }

    // Level 4: Summary contains task word
    if (score < 0.5) {
      for (const w of taskWords) {
        if (summary.toLowerCase().includes(w)) {
          score = Math.max(score, 0.3);
          matchType = 'summary';
          break;
        }
      }
    }

    if (score > 0) {
      scored.push({ score, matchType, entry: e, summary: summary.slice(0, 200) });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);

  return {
    task,
    total_matches: top.length,
    results: top.map(r => ({
      id: r.entry.id,
      title: r.entry.title,
      patternKey: r.entry.patternKey,
      score: r.score,
      matchType: r.matchType,
      status: r.entry.status,
      priority: r.entry.priority,
      recurrence: r.entry.recurrence,
      summary: r.summary,
    })),
    warnings: top.filter(r => r.entry.status === 'recurrent' || r.entry.recurrence >= 3).map(r => ({
      id: r.entry.id,
      title: r.entry.title,
      reason: r.entry.recurrence >= 3 ? `重复出现 ${r.entry.recurrence} 次` : '已标记为 recurrent',
      patternKey: r.entry.patternKey,
    })),
  };
}

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.on('data', c => chunks.push(c));
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    process.stdin.on('error', reject);
  });
}

async function main() {
  const subcommand = process.argv[2];

  if (!subcommand || subcommand === '--help') {
    console.log(`用法:
  node ... add --json '[...]'              ← 添加条目
  node ... add < learnings.json
  node ... add --stdin                     ← 读取 stdin（显式模式）
  node ... recall --task "<描述>"           ← 按任务召回相关条目
  node ... recall --task "<描述>" --limit 5
  node ... delete --id <LRN-ID>            ← 按 ID 删除
  node ... delete --key <Pattern-Key>      ← 按 Pattern-Key 删除
  node ... report                          ← 晋升 + 归档报告

JSON 字段（每个条目）:
  title            (必填) 条目标题
  patternKey       (必填) 去重键
  scope            (必填) project-specific | cross-project | opencode-self
  priority         (可选) high | medium | low (默认 medium)
  status           (可选) new | fixed | verified | recurrent | archived (default new)
  summary          (必填) 摘要
  details          (可选) 详情
  suggestedAction  (可选) 改进建议
  source           (可选) 来源
  relatedFiles     (可选) 相关文件路径

recall 模式:
  接受 --task 描述当前任务，按 Pattern-Key 前缀 + 关键词匹配召回相关条目。
  匹配级别: prefix(0.9) > key-match(0.7) > title(0.5) > summary(0.3)
  recurrence≥3 或 status=recurrent 的条目自动归入 warnings。

Windows 注意:
   PowerShell 传 --json 时会附带外层引号导致 JSON 解析失败。
   推荐用 stdin 模式:
     Get-Content learnings.json -Raw | node ... add
   或在 PowerShell 中用此处字符串 + --stdin:
    @'
    [{...}]
    '@ | node ... add --stdin

输出: 处理后自动输出 JSON 报告，含 promotions + archive 检查。`);
    return;
  }

  if (subcommand === 'report') {
    const content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
    const promotions = checkPromotions(content);
    const archive = checkArchive(content);
    const report = { promotions, archive };
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (subcommand === 'recall') {
    const taskIdx = process.argv.indexOf('--task');
    const limitIdx = process.argv.indexOf('--limit');
    const brief = process.argv.includes('--brief');
    const task = taskIdx >= 0 ? process.argv[taskIdx + 1] : null;
    const limit = limitIdx >= 0 ? parseInt(process.argv[limitIdx + 1], 10) : 8;
    if (!task) { console.error('请提供 --task "<任务描述>"'); process.exit(1); }
    const result = recallByTask(task, limit);
    if (brief) {
      const compact = {
        task: result.task,
        results: result.results.map(r => ({
          id: r.id, title: r.title, score: r.score, matchType: r.matchType,
          status: r.status, recurrence: r.recurrence,
        })),
        warnings: result.warnings,
      };
      process.stdout.write(JSON.stringify(compact) + '\n');
    } else {
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    }
    process.exit(0);
  }

  if (subcommand === 'delete') {
    const id = process.argv.indexOf('--id') >= 0 ? process.argv[process.argv.indexOf('--id') + 1] : null;
    const key = process.argv.indexOf('--key') >= 0 ? process.argv[process.argv.indexOf('--key') + 1] : null;
    if (!id && !key) { console.error('请提供 --id <LRN-ID> 或 --key <Pattern-Key>'); process.exit(1); }
    let content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
    const entries = parseAllEntries(content);
    const target = id ? entries.find(e => e.id === id) : entries.find(e => e.patternKey === key);
    if (!target) { console.error(`未找到${id ? ' ID: ' + id : ' Pattern-Key: ' + key}`); process.exit(1); }
    content = content.slice(0, target.start) + content.slice(target.end);
    content = content.replace(/\n{3,}/g, '\n\n');
    fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));
    // Clean session-state if present
    if (fs.existsSync(SESSION_STATE)) {
      const state = JSON.parse(fs.readFileSync(SESSION_STATE, 'utf-8'));
      state.activeLearnings = (state.activeLearnings || []).filter(a => a !== target.id);
      fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
    }
    console.log(JSON.stringify({ deleted: { id: target.id, title: target.title, patternKey: target.patternKey } }, null, 2));
    return;
  }

  if (subcommand !== 'add') {
    console.error(`未知子命令: ${subcommand}`);
    process.exit(1);
  }

  if (process.argv.includes('--help')) {
    console.log(`用法:
  node ... add --json '[...]'
  node ... add < learnings.json
  node ... add --stdin                     ← 读取 stdin（显式模式）
  node ... delete --id <LRN-ID>            ← 按 ID 删除
  node ... delete --key <Pattern-Key>      ← 按 Pattern-Key 删除

JSON 字段（每个条目）:
  title            (必填) 条目标题
  patternKey       (必填) 去重键
  scope            (必填) project-specific | cross-project | opencode-self
  priority         (可选) high | medium | low (默认 medium)
  status           (可选) new | fixed | verified | recurrent | archived (default new)
  summary          (必填) 摘要
  details          (可选) 详情
  suggestedAction  (可选) 改进建议
  source           (可选) 来源
  relatedFiles     (可选) 相关文件路径

Windows 注意:
   PowerShell 传 --json 时会附带外层引号导致 JSON 解析失败。
   推荐用 stdin 模式:
     Get-Content learnings.json -Raw | node ... add
   或在 PowerShell 中用此处字符串 + --stdin:
    @'
    [{...}]
    '@ | node ... add --stdin

输出: 处理后自动输出 JSON 报告，含 promotions + archive 检查。`);
    return;
  }

  let raw;
  const jsonArgIndex = process.argv.indexOf('--json');
  if (jsonArgIndex >= 0) {
    let val = process.argv[jsonArgIndex + 1];
    if (!val) { console.error('--json 缺少值'); process.exit(1); }
    try { raw = JSON.parse(val); }
    catch {
      // Try stripping shell quotes (PowerShell/cmd adds '..."' around the value)
      const stripped = val.replace(/^['"]|['"]$/g, '');
      try { raw = JSON.parse(stripped); }
      catch { console.error(`--json JSON 解析失败。PowerShell 推荐用 stdin:\n  Get-Content learnings.json -Raw | node ... add`); process.exit(1); }
    }
  } else if (process.argv.includes('--stdin') || !process.stdin.isTTY) {
    const input = await readStdin();
    if (!input.trim()) { console.error('stdin 为空'); process.exit(1); }
    try { raw = JSON.parse(input); }
    catch (e) { console.error(`stdin JSON 解析失败: ${e.message}`); process.exit(1); }
  } else {
    console.error('请提供 --json 参数或通过 stdin 传入 JSON');
    process.exit(1);
  }

  const dataArray = Array.isArray(raw) ? raw : [raw];
  const results = processEntries(dataArray);

  // Post-process: report + check promotions + archive
  const content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
  const promotions = checkPromotions(content);
  const archive = checkArchive(content);

  const report = { results, promotions, archive };
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exit(0);
}

main().catch(err => { console.error(err.message); process.exit(1); });
