import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseEntries } from './lib/parse-entries.mjs';
import { scanCoveredPatternKeys, checkCoverage } from './lib/coverage.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const ARCHIVED = path.join(ROOT, '.opencode/learnings/ARCHIVED_LEARNINGS.md');
const SESSION_STATE = path.join(ROOT, '.opencode/learnings/session-state.json');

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
    if (e.patternKey === patternKey) return { entry: e, source: 'active' };
  }
  // Also check archived entries to prevent duplicate Pattern-Key after archive
  if (fs.existsSync(ARCHIVED)) {
    const archivedContent = fs.readFileSync(ARCHIVED, 'utf-8').replace(/\r\n/g, '\n');
    const archivedEntries = parseAllEntries(archivedContent);
    for (const e of archivedEntries) {
      if (e.patternKey === patternKey) return { entry: e, source: 'archived' };
    }
  }
  return null;
}

function parseAllEntries(content) {
  return parseEntries(content).map(e => ({ ...e, scope: e.scope || 'project-specific' }));
}

function updateEntry(content, existing, data) {
  const newRecur = Object.hasOwn(data, 'recurrenceOverride')
    ? data.recurrenceOverride
    : existing.recurrence + 1;
  const lines = [];
  lines.push(`## [${existing.id}] ${data.title || existing.title}`);
  lines.push('');
  lines.push(`**Logged**: ${existing.logged || today()}`);
  lines.push(`**Priority**: ${data.priority || existing.priority || 'medium'}`);
  lines.push(`**Status**: ${data.status || existing.status || 'new'}`);
  lines.push(`**Scope**: ${data.scope || existing.scope || 'project-specific'}`);
  lines.push(`**Pattern-Key**: ${data.patternKey || existing.patternKey}`);
  lines.push(`**Recurrence-Count**: ${newRecur}`);
  lines.push(`**Handled**: ${data.handled || existing.handled || 'pending'}`);
  lines.push('');
  lines.push('### Summary');
  lines.push('');
  lines.push(data.summary || '(summary)');
  lines.push('');
  if (Object.hasOwn(data, 'details') ? data.details : existing.details) {
    lines.push('### Details');
    lines.push('');
    lines.push(Object.hasOwn(data, 'details') ? (data.details || '') : existing.details);
    lines.push('');
  }
  if (Object.hasOwn(data, 'suggestedAction') ? data.suggestedAction : existing.suggestedAction) {
    lines.push('### Suggested Action');
    lines.push('');
    lines.push(Object.hasOwn(data, 'suggestedAction') ? (data.suggestedAction || '') : existing.suggestedAction);
    lines.push('');
  }
  lines.push('### Metadata');
  lines.push('');
  lines.push(`- Source: ${data.source || 'analysis'}`);
  lines.push(`- Scope: ${data.scope || existing.scope || 'project-specific'}`);
  if (data.relatedFiles || existing.relatedFiles) lines.push(`- Related Files: ${data.relatedFiles || existing.relatedFiles}`);
  lines.push('- See Also:');
  return content.slice(0, existing.start) + lines.join('\n') + content.slice(existing.end);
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
  lines.push(`**Handled**: ${data.handled || 'pending'}`);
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

function assessAdmissibility(data) {
  const reasons = [];
  const hasSourceAnchor = data.source && data.source !== 'analysis';
  const hasFileAnchor = data.relatedFiles && data.relatedFiles.trim().length > 0;
  const hasEventAnchor = data.summary && /[`:]|error|exit.?code|路径|配置|命令|报错|失败|提示|warn|err|fail|错误|异常|（.*?）/i.test(data.summary);
  const hasActionAnchor = data.suggestedAction && data.suggestedAction.trim().length > 0;
  const anchorsPresent = [hasSourceAnchor, hasFileAnchor, hasEventAnchor, hasActionAnchor];
  const anchorsMet = anchorsPresent.some(Boolean);

  if (!anchorsMet) {
    const hints = [];
    if (!hasSourceAnchor) hints.push('设置 source 为 conversation / error / user_feedback');
    if (!hasFileAnchor) hints.push('补充 relatedFiles 指向具体文件');
    if (!hasEventAnchor) hints.push('在 summary 中引用具体命令/错误/配置（如 \`命令\`、error、路径）');
    if (!hasActionAnchor) hints.push('添加 suggestedAction 指定修复步骤');
    reasons.push(`缺少可验证锚点（来源/文件/事件/行动四项至少填一项）\n      建议：${hints.join('；')}`);
  }

  const opinionPattern = /我觉得|我认为|应该|建议|prefer|better to/i;
  if (!anchorsMet && (opinionPattern.test(data.summary || '') || opinionPattern.test(data.title || ''))) {
    reasons.push('纯主观观点，缺乏具体事件驱动');
  }

  return { admissible: reasons.length === 0, reasons };
}

function updateSessionState(id, title) {
  if (!fs.existsSync(SESSION_STATE)) return;
  const raw = fs.readFileSync(SESSION_STATE, 'utf-8');
  let state;
  try { state = JSON.parse(raw); } catch { return; }
  if (!state.activeLearnings) state.activeLearnings = [];
  if (!state.activeLearnings.includes(id)) {
    state.activeLearnings.push(id);
  }
  // Trim activeLearnings if over 50, removing fixed/verified entries first
  if (state.activeLearnings.length > 50) {
    const content = readLearnings();
    const entries = parseAllEntries(content);
    const statusOrder = { fixed: 0, verified: 0, archived: 1, resolved: 2, new: 3, recurrent: 4 };
    state.activeLearnings.sort((a, b) => {
      const ea = entries.find(e => e.id === a);
      const eb = entries.find(e => e.id === b);
      const sa = (ea ? (statusOrder[ea.status] ?? 3) : 3);
      const sb = (eb ? (statusOrder[eb.status] ?? 3) : 3);
      return sa - sb;
    });
    state.activeLearnings = state.activeLearnings.slice(0, 50);
  }
  state.lastTopic = title;
  state.lastUpdate = new Date().toISOString();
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
  const candidates = [];
  for (const e of entries) {
    if (e.handled !== 'pending') continue;
    const needsPromotion = e.recurrence >= 2 || e.priority === 'high' || e.priority === 'critical';
    if (!needsPromotion) continue;
    const route = determineRoute(e);
    candidates.push({
      id: e.id,
      patternKey: e.patternKey,
      title: e.title,
      reason: e.recurrence >= 2 ? `Recurrence=${e.recurrence}` : 'Priority=high',
      route: route,
    });
  }
  const coveredKeys = scanCoveredPatternKeys(ROOT);
  const coverage = checkCoverage(candidates, coveredKeys);
  return {
    promotions: coverage.uncovered,
    coveredPromotions: candidates.filter(e => coveredKeys.has(e.patternKey) || coveredKeys.has(e.id)),
    totalCandidates: candidates.length,
    coveredCount: coverage.covered,
  };
}

function checkArchive(content) {
  const entries = parseAllEntries(content);
  const projectSpecific = entries.filter(e => e.scope === 'project-specific');
  const projectSpecificCount = projectSpecific.length;

  const archivable = [];
  for (const e of entries) {
    if (e.priority === 'high' || e.priority === 'critical') continue;
    if (e.recurrence >= 2) continue;
    if (e.status !== 'fixed' && e.status !== 'verified') continue;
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

function formatHumanOutput(opts) {
  const { results, promotions, coveredCount, archive, handledStats } = opts;
  const lines = [];

  // results section
  if (results) {
    for (const r of results.added || []) {
      lines.push(`✅ 已记录：${r.title}`);
    }
    for (const r of results.updated || []) {
      lines.push(`🔄 已更新：${r.title}`);
    }
    if (results.added?.length || results.updated?.length) lines.push('');
  }

  // handled stats section
  if (handledStats) {
    lines.push(`📊 Handled 分布:`);
    for (const [k, v] of Object.entries(handledStats)) {
      lines.push(`  ${k}: ${v}`);
    }
    lines.push('');
  }

  // promotions section
  const promoLines = [];
  if (coveredCount > 0) {
    promoLines.push(`✅ 已覆盖跳过: ${coveredCount} 条（已在 AGENTS.md/SKILL.md 中嵌入）`);
  }
  if (promotions?.length) {
    promoLines.push(`共 ${promotions.length} 条经验建议写入目标文档：`);
  }
  for (const p of promotions || []) {
    const target = p.route?.target;
    if (!target) continue;
    const cleanTarget = target.replace(/（grep 确认是否已覆盖）/, '');
    const action = p.route.type === 'command' ? '写进命令文档' :
                   p.route.type === 'agent' ? '写进 Agent 配置' :
                   p.route.type === 'cross-domain' ? '加到全局规则' :
                   '写进技能文档';
    promoLines.push(`  • ${cleanTarget}（${action}）`);
  }
  if (promoLines.length) {
    lines.push(...promoLines);
    lines.push('');
  }

  // archive section
  if (archive) {
    const pCount = archive.projectSpecificCount || 0;
    const archivableCount = (archive.archivable || []).length;
    const notes = [];
    notes.push(`项目专属条目 ${pCount} 条`);
    if (archivableCount) notes.push(`${archivableCount} 条超过 30 天可归档`);
    if (notes.length) {
      lines.push(`📦 ${notes.join('，')}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

function processEntries(dataArray) {
  let content = readLearnings();
  const results = { added: [], updated: [] };

  for (const data of dataArray) {
    // Normalize relatedFiles: accept both comma-separated string and JSON array
    if (Array.isArray(data.relatedFiles)) {
      data.relatedFiles = data.relatedFiles.join(', ');
    }
    if (!data.title || !data.patternKey || !data.scope || !data.summary) {
      results.added.push({ title: data.title || '(untitled)', error: '缺少必填字段: title, patternKey, scope, summary', action: 'skipped' });
      continue;
    }

    // Validate enum fields
    const validPriorities = ['high', 'medium', 'low', 'critical'];
    const validScopes = ['project-specific', 'cross-project', 'opencode-self'];
    const validStatuses = ['new', 'fixed', 'verified', 'recurrent', 'archived'];
    if (data.priority && !validPriorities.includes(data.priority)) {
      results.added.push({ title: data.title, error: `无效 priority: ${data.priority}（有效值: ${validPriorities.join(', ')}）`, action: 'skipped' });
      continue;
    }
    if (!validScopes.includes(data.scope)) {
      results.added.push({ title: data.title, error: `无效 scope: ${data.scope}（有效值: ${validScopes.join(', ')}）`, action: 'skipped' });
      continue;
    }
    if (data.status && !validStatuses.includes(data.status)) {
      results.added.push({ title: data.title, error: `无效 status: ${data.status}（有效值: ${validStatuses.join(', ')}）`, action: 'skipped' });
      continue;
    }

    const { admissible, reasons } = assessAdmissibility(data);
    if (!admissible) {
      results.added.push({ title: data.title, error: `不满足 LEARNINGS 准入门条件\n      原因：${reasons.join('\n      ')}`, action: 'skipped' });
      continue;
    }

    const existing = findExistingByPatternKey(content, data.patternKey);
    if (existing) {
      if (existing.source === 'archived') {
        results.added.push({ id: existing.entry.id, title: data.title, error: `Pattern-Key 冲突：已归档条目 ${existing.entry.id} 使用相同键`, action: 'skipped' });
        continue;
      }
      content = updateEntry(content, existing.entry, data);
      results.updated.push({ id: existing.entry.id, title: data.title || existing.entry.title, action: 'updated' });
      updateSessionState(existing.entry.id, data.title || existing.entry.title);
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

function readArchived() {
  if (!fs.existsSync(ARCHIVED)) return '';
  return fs.readFileSync(ARCHIVED, 'utf-8').replace(/\r\n/g, '\n');
}

function recallByTask(task, limit = 8) {
  const content = readLearnings();
  const entries = parseAllEntries(content);
  // Also search archived entries so archived knowledge remains discoverable
  const archivedContent = readArchived();
  const archivedEntries = archivedContent ? parseAllEntries(archivedContent) : [];
  for (const e of archivedEntries) {
    e._archived = true;
    entries.push(e);
  }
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

  // Lower weight for archived entries so active entries rank higher
  for (const s of scored) {
    if (s.entry._archived) s.score *= 0.85;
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
      handled: r.entry.handled || 'pending',
      summary: r.summary,
      archived: r.entry._archived || false,
    })),
    warnings: top.filter(r => r.entry.status === 'recurrent' || (r.entry.recurrence >= 3 && r.entry.status !== 'fixed' && r.entry.status !== 'verified')).map(r => ({
      id: r.entry.id,
      title: r.entry.title,
      recurrence: r.entry.recurrence,
      reason: r.entry.recurrence >= 3 ? `重复出现 ${r.entry.recurrence} 次` : '已标记为 recurrent',
      patternKey: r.entry.patternKey,
    })),
  };
}

function readStdin(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const timer = setTimeout(() => {
      process.stdin.removeAllListeners('data');
      process.stdin.removeAllListeners('end');
      process.stdin.removeAllListeners('error');
      reject(new Error(`stdin 读取超时 (${timeoutMs}ms)，请检查是否有管道输入`));
    }, timeoutMs);
    process.stdin.on('data', c => chunks.push(c));
    process.stdin.on('end', () => { clearTimeout(timer); resolve(Buffer.concat(chunks).toString('utf-8')); });
    process.stdin.on('error', (err) => { clearTimeout(timer); reject(err); });
  });
}

function readLearnings() {
  if (!fs.existsSync(LEARNINGS)) {
    fs.writeFileSync(LEARNINGS, '# LEARNINGS\n\n');
  }
  return fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');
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
  node ... recall --help                    ← 查看用法
  node ... delete --id <LRN-ID>            ← 按 ID 删除
  node ... delete --key <Pattern-Key>      ← 按 Pattern-Key 删除
  node ... delete --help                   ← 查看用法
   node ... archive --id <LRN-ID>           ← 按 ID 归档
   node ... archive --by-handled <status> [--yes]  ← 按 handled 状态归档（如 covered）
   node ... report                          ← 晋升 + 归档报告
   node ... designer --help                  ← Designer 进化管道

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
  handled          (可选) pending | covered | embedded | superseded | no-action (default pending)
  relatedFiles     (可选) 相关文件路径（多个用逗号分隔的字符串，如 ".opencode/skills/foo/SKILL.md, .opencode/agents/bar.md"）
  recurrenceOverride (可选) 覆盖自动递增的 Recurrence-Count（用于修正已修复条目的计数）

recall 模式:
  接受 --task 描述当前任务，按 Pattern-Key 前缀 + 关键词匹配召回相关条目。
  匹配级别: prefix(0.9) > key-match(0.7) > title(0.5) > summary(0.3)
  recurrence≥3 或 status=recurrent 的条目自动归入 warnings。

Windows 注意:
   PowerShell 管道可能损坏包含特殊字符的 JSON（中文引号、反斜杠等）。
  推荐写入临时文件再管道:
       $json | Out-File -Encoding utf8 .opencode/.tmp/learning.json
       Get-Content .opencode/.tmp/learning.json -Raw | node ... add
  或用 --json 参数（脚本自动处理外层引号）:
       node ... add --json '{"title":"...","patternKey":"...","scope":"opencode-self","summary":"..."}'

输出: 处理后输出人话报告，列出新增/更新的条目 + 建议写入的目标文档。`);
    return;
  }

  if (subcommand === 'report') {
    const content = readLearnings();
    const entries = parseAllEntries(content);
    const handledStats = {};
    for (const e of entries) {
      const h = e.handled || 'pending';
      handledStats[h] = (handledStats[h] || 0) + 1;
    }
    const promoResult = checkPromotions(content);
    const archive = checkArchive(content);

    // Skill bank version info
    const sbPath = path.join(__dirname, '../references/skill-bank.json');
    let sbVersion = 'N/A';
    if (fs.existsSync(sbPath)) {
      try {
        const sb = JSON.parse(fs.readFileSync(sbPath, 'utf-8'));
        sbVersion = sb.version || 'N/A';
      } catch { /* ignore */ }
    }

    console.log(formatHumanOutput({ promotions: promoResult.promotions, coveredCount: promoResult.coveredCount, archive, handledStats }));
    console.log(`🔧 Skill Bank: v${sbVersion}`);
    return;
  }

  if (subcommand === 'recall') {
    if (process.argv.includes('--help')) {
      console.log('用法: node ... recall --task "<任务描述>" [--brief] [--limit <N>]\n按 Pattern-Key 前缀 + 关键词匹配召回相关条目。');
      return;
    }
    const taskIdx = process.argv.indexOf('--task');
    const limitIdx = process.argv.indexOf('--limit');
    const brief = process.argv.includes('--brief');
    const task = taskIdx >= 0 ? process.argv[taskIdx + 1] : null;
    const limit = limitIdx >= 0 ? parseInt(process.argv[limitIdx + 1], 10) : 8;
    if (!task) { console.error('请提供 --task "<任务描述>"'); process.exit(1); }
    const result = recallByTask(task, limit);
    if (brief) {
      const lines = [`[记忆] 找到 ${result.results.length} 条相关经验：`];
      const scoreLabel = s => s >= 0.7 ? '高相关' : s >= 0.4 ? '中相关' : '低相关';
      for (const r of result.results) {
        lines.push(`  - [${r.id}] ${r.title}（${scoreLabel(r.score)}）`);
      }
      if (result.warnings.length) {
        lines.push('');
        lines.push('⚠️ 注意：以下问题反复出现：');
        for (const w of result.warnings) {
          const cnt = w.recurrence || 1;
          lines.push(`  - ${w.title} — 第 ${cnt} 次出现`);
        }
      }
      process.stdout.write(lines.join('\n') + '\n');
    } else {
      // Full output still JSON for programmatic use
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    }
    process.exit(0);
  }

  if (subcommand === 'delete') {
    if (process.argv.includes('--help')) {
      console.log('用法: node ... delete --id <LRN-ID> | --key <Pattern-Key>\n按 ID 或 Pattern-Key 删除条目。');
      return;
    }
    const id = process.argv.indexOf('--id') >= 0 ? process.argv[process.argv.indexOf('--id') + 1] : null;
    const key = process.argv.indexOf('--key') >= 0 ? process.argv[process.argv.indexOf('--key') + 1] : null;
    if (!id && !key) { console.error('请提供 --id <LRN-ID> 或 --key <Pattern-Key>'); process.exit(1); }
    let content = readLearnings();
    const entries = parseAllEntries(content);
    const target = id ? entries.find(e => e.id === id) : entries.find(e => e.patternKey === key);
    if (!target) {
      // 搜索 ARCHIVED_LEARNINGS.md 提示用户
      if (fs.existsSync(ARCHIVED)) {
        const archivedContent = fs.readFileSync(ARCHIVED, 'utf-8');
        const archivedEntries = parseAllEntries(archivedContent);
        const inArchive = id ? archivedEntries.find(e => e.id === id) : archivedEntries.find(e => e.patternKey === key);
        if (inArchive) {
          console.error(`条目已归档在 ARCHIVED_LEARNINGS.md，请使用 archive --restore 或手动删除。`);
          process.exit(1);
        }
      }
      console.error(`未找到${id ? ' ID: ' + id : ' Pattern-Key: ' + key}`);
      process.exit(1);
    }
    content = content.slice(0, target.start) + content.slice(target.end);
    content = content.replace(/\n{3,}/g, '\n\n');
    fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));
    // Clean session-state if present
    if (fs.existsSync(SESSION_STATE)) {
      try {
        const state = JSON.parse(fs.readFileSync(SESSION_STATE, 'utf-8'));
        state.activeLearnings = (state.activeLearnings || []).filter(a => a !== target.id);
        fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
      } catch { /* session-state 损坏，跳过清理 */ }
    }
    console.log(`🗑️ 已删除：${target.title}`);
    return;
  }

  if (subcommand === 'scan') {
    if (process.argv.includes('--help')) {
      console.log('用法: node ... scan --skill <技能名> [--dry-run]\n扫描技能文档与 LEARNINGS.md 的覆盖度，建议 handled=covered。\n--dry-run 仅预览不写入。');
      return;
    }
    const skillName = process.argv.indexOf('--skill') >= 0 ? process.argv[process.argv.indexOf('--skill') + 1] : null;
    const scanDryRun = process.argv.includes('--dry-run');
    if (!skillName) { console.error('请提供 --skill <技能名>'); process.exit(1); }

    // Find skill directory
    const skillDir = path.join(ROOT, '.opencode/skills', skillName);
    if (!fs.existsSync(skillDir)) { console.error('技能目录不存在: ' + skillDir); process.exit(1); }

    // Read skill docs for keyword extraction
    const skillContent = [];
    const skillFiles = ['SKILL.md', 'references/common-traps.md', 'references/checklists.md', 'references/templates.md'];
    for (const f of skillFiles) {
      const fp = path.join(skillDir, f);
      if (fs.existsSync(fp)) skillContent.push(fs.readFileSync(fp, 'utf-8').replace(/\r\n/g, '\n'));
    }
    const combined = skillContent.join('\n').toLowerCase();

    // Read learnings entries with Related Files pointing to this skill
    const learningsContent = readLearnings();
    const entries = parseAllEntries(learningsContent);
    const candidates = entries.filter(e =>
      e.relatedFiles && e.relatedFiles.includes(skillName) && (e.handled || 'pending') === 'pending'
    );

    if (!candidates.length) { console.log('未找到待评估条目'); return; }

    // Simple keyword coverage check: extract key phrases from each entry's title/summary
    let suggestCount = 0;
    for (const e of candidates) {
      const keywords = (e.title + ' ' + (e.summary || '')).toLowerCase()
        .split(/[\s,;\-–—]+/).filter(w => w.length > 3).slice(0, 10);
      const matchCount = keywords.filter(w => combined.includes(w)).length;
      const ratio = keywords.length > 0 ? matchCount / keywords.length : 0;
      const suggestion = ratio >= 0.4 ? 'covered' : 'pending';
      if (suggestion === 'covered') suggestCount++;
      console.log(`  [${e.id}] ${e.title} — 匹配 ${matchCount}/${keywords.length} → ${suggestion}`);
    }
    console.log(`\n建议 covered: ${suggestCount} / ${candidates.length}`);
    return;
  }

  if (subcommand === 'archive') {
    if (process.argv.includes('--help')) {
      console.log('用法:\n  node ... archive --id <LRN-ID>           ← 按 ID 归档\n  node ... archive --by-handled <值> [--dry-run] [--yes]  ← 按 Handled 状态批量归档（值: covered/embedded/no-action）\n  node ... archive --select <值>         ← 输出候选 ID（可管道）\n  node ... archive --commit               ← 从 stdin 读 ID 列表执行归档');
      return;
    }

    const id = process.argv.indexOf('--id') >= 0 ? process.argv[process.argv.indexOf('--id') + 1] : null;
    const byHandled = process.argv.indexOf('--by-handled') >= 0 ? process.argv[process.argv.indexOf('--by-handled') + 1] : null;
    const bySelect = process.argv.indexOf('--select') >= 0 ? process.argv[process.argv.indexOf('--select') + 1] : null;
    const commitFlag = process.argv.includes('--commit');
    const allFlag = process.argv.includes('--all') || !!byHandled;
    const dryRun = process.argv.includes('--dry-run');
    if (!id && !byHandled && !bySelect && !commitFlag) { console.error('请提供 --id, --by-handled, --select, 或 --commit'); process.exit(1); }

    let content = readLearnings();
    const entries = parseAllEntries(content);

    // Support --select (output candidate IDs to stdout, pipeable)
    if (bySelect) {
      const validHandled = ['covered', 'embedded', 'no-action', 'pending'];
      if (!validHandled.includes(bySelect)) { console.error('有效值: ' + validHandled.join(', ')); process.exit(1); }
      const matched = entries.filter(e => (e.handled || 'pending') === bySelect && e.status !== 'archived');
      for (const m of matched) console.log(m.id);
      return;
    }

    // Support --commit (read IDs from stdin and archive them)
    if (commitFlag) {
      const input = await readStdin(30000);
      const ids = input.trim().split(/\s+/).filter(Boolean);
      if (!ids.length) { console.log('stdin 无 ID'); return; }
      const toArchive = ids.map(id => entries.find(e => e.id === id)).filter(Boolean);
      if (!toArchive.length) { console.log('stdin 中无匹配的 ID'); return; }
      toArchive.sort((a, b) => b.start - a.start);
      const result = await doMoveToArchive(toArchive);
      if (result.length) {
        for (const t of result) content = content.slice(0, t.start) + content.slice(t.end);
        content = content.replace(/\n{3,}/g, '\n\n');
        fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));
        for (const t of result) console.log(`📦 已归档：${t.title}`);
      }
      return;
    }

    async function doMoveToArchive(targets) {
      let archivedContent = '';
      if (fs.existsSync(ARCHIVED)) {
        archivedContent = fs.readFileSync(ARCHIVED, 'utf-8').replace(/\r\n/g, '\n');
      } else {
        archivedContent = '# Archived Learnings\n\n';
      }
      const archivedEntries = parseAllEntries(archivedContent);

      const result = [];
      for (const target of targets) {
        if (archivedEntries.some(e => e.id === target.id)) {
          console.log(`⏭️ 跳过（已在归档中）：${target.title}`);
          continue;
        }
        result.push(target);
        archivedContent = archivedContent.trimEnd() + '\n\n' + target.block + '\n';
      }
      if (!result.length) return result;

      // Write ARCHIVED first: if this fails, LEARNINGS is untouched
      try {
        fs.writeFileSync(ARCHIVED, archivedContent.replace(/\n/g, '\r\n'));
      } catch (err) {
        console.error(`归档写入失败: ${err.message}`);
        return [];
      }
      return result;
    }

    // Collect archivables
    const candidates = [];
    if (byHandled) {
      // Select by handled status
      for (const e of entries) {
        if ((e.handled || 'pending') === byHandled && e.status !== 'archived') candidates.push(e);
      }
    } else {
      // Legacy filter: fixed/verified, non-high, >= 30 days
      for (const e of entries) {
        if (e.priority === 'high' || e.priority === 'critical') continue;
        if (e.recurrence >= 2) continue;
        if (e.status !== 'fixed' && e.status !== 'verified') continue;
        if (!e.logged) continue;
        if (daysSince(e.logged) >= 30) candidates.push(e);
      }
    }

    const toArchive = [];
    if (id) {
      const target = entries.find(e => e.id === id);
      if (!target) { console.error(`未找到 ID: ${id}`); process.exit(1); }
      toArchive.push(target);
    } else {
      if (!candidates.length) { console.log('📦 无可归档条目'); return; }
      toArchive.push(...candidates);
    }

    if (dryRun) {
      console.log(`📋 预览：将归档 ${toArchive.length} 条：`);
      for (const t of toArchive) console.log(`  - [${t.id}] ${t.title}`);
      return;
    }

    // --all/by-handled requires confirmation (--yes to skip in non-TTY/automation)
    if (allFlag || byHandled) {
      console.log(`即将归档 ${toArchive.length} 条条目：`);
      for (const t of toArchive.slice(0, 5)) console.log(`  - [${t.id}] ${t.title}`);
      if (toArchive.length > 5) console.log(`  ... 等共 ${toArchive.length} 条`);
      if (process.argv.includes('--yes')) {
        // Explicit --yes flag skips confirmation
      } else if (process.stdin.isTTY) {
        console.log('确认执行？(y/N)');
        const readline = await import('readline');
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        const answer = await new Promise(resolve => rl.question('', resolve));
        rl.close();
        if (answer.toLowerCase() !== 'y') { console.log('已取消'); return; }
      } else {
        console.error('非交互式环境：请添加 --yes 确认归档，或先执行 --dry-run 预览');
        return;
      }
    }

    toArchive.sort((a, b) => b.start - a.start);
    const result = await doMoveToArchive(toArchive);
    if (!result.length) return;
    for (const target of result) {
      content = content.slice(0, target.start) + content.slice(target.end);
    }
    content = content.replace(/\n{3,}/g, '\n\n');
    fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));

    // Clean session-state
    if (fs.existsSync(SESSION_STATE)) {
      try {
        const state = JSON.parse(fs.readFileSync(SESSION_STATE, 'utf-8'));
        const archivedIds = result.map(e => e.id);
        state.activeLearnings = (state.activeLearnings || []).filter(a => !archivedIds.includes(a));
        state.lastUpdate = new Date().toISOString();
        fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
      } catch { /* session-state 损坏，跳过清理 */ }
    }

    for (const target of result) {
      console.log(`📦 已归档：${target.title}`);
    }
    return;
  }

  if (subcommand === 'designer') {
    const { spawnSync } = await import('child_process');
    const designerPath = path.join(__dirname, 'designer.mjs');
    const designerArgs = process.argv.slice(3);
    const result = spawnSync('node', [designerPath, ...designerArgs], {
      stdio: 'inherit',
      cwd: ROOT,
    });
    if (result.error) {
      console.error('Designer 执行失败:', result.error.message);
      process.exit(1);
    }
    process.exit(result.status || 0);
  }

  if (subcommand !== 'add') {
    console.error(`未知子命令: ${subcommand}`);
    process.exit(1);
  }

  if (process.argv.includes('--help')) {
    console.log(`用法:
  node ... add --json '[...]'              ← 添加条目
  node ... add < learnings.json
  node ... add --stdin                     ← 读取 stdin（显式模式）

字段说明与完整用法见顶层 --help（不带子命令运行）。`);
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
    catch (e) {
      const preview = input.trim().slice(0, 200).replace(/\n/g, '\\n');
      console.error(`stdin JSON 解析失败: ${e.message}\n收到内容前 200 字符: ${preview}`);
      process.exit(1);
    }
  } else {
    console.error('请提供 --json 参数或通过 stdin 传入 JSON');
    process.exit(1);
  }

  const dataArray = Array.isArray(raw) ? raw : [raw];
  const results = processEntries(dataArray);

  // Show only what was just added/updated (not all historical promotions)
  const lines = [];
  for (const r of results.added || []) {
    if (r.error) {
      lines.push(`❌ 跳过：${r.title} — ${r.error}`);
    } else {
      lines.push(`✅ 已记录：${r.title}`);
    }
  }
  for (const r of results.updated || []) {
    lines.push(`🔄 已更新：${r.title}`);
  }
  if (!lines.length) lines.push('✅ 无变更');
  process.stdout.write(lines.join('\n') + '\n');

  // Post-add: scan new/updated entries for coverage
  const scanLines = [];
  for (const item of dataArray) {
    if (!item.relatedFiles) continue;
    const skillMatch = item.relatedFiles.match(/\.opencode\/skills\/([^/]+)/);
    if (!skillMatch) continue;
    const skillName = skillMatch[1];
    const skillDir = path.join(ROOT, '.opencode/skills', skillName);
    if (!fs.existsSync(skillDir)) continue;

    const skillContent = [];
    for (const f of ['SKILL.md', 'references/common-traps.md']) {
      const fp = path.join(skillDir, f);
      if (fs.existsSync(fp)) skillContent.push(fs.readFileSync(fp, 'utf-8').replace(/\r\n/g, '\n'));
    }
    if (!skillContent.length) continue;

    const combined = skillContent.join('\n').toLowerCase();
    const keywords = ((item.title || '') + ' ' + (item.summary || '')).toLowerCase()
      .split(/[\s,;\-–—]+/).filter(w => w.length > 3).slice(0, 10);
    const matchCount = keywords.filter(w => combined.includes(w)).length;
    const ratio = keywords.length > 0 ? matchCount / keywords.length : 0;
    const suggestion = ratio >= 0.4 ? 'covered' : 'pending';

    scanLines.push(`📋 覆盖度: [${item.title || '(untitled)'}] → ${skillName}，匹配 ${matchCount}/${keywords.length} → 建议 handled=${suggestion}`);
  }
  if (scanLines.length) process.stdout.write('\n' + scanLines.join('\n') + '\n');

  process.exit(0);
}

main().catch(err => { console.error(err.message); process.exit(1); });
