import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');
const LEARNINGS = path.join(ROOT, '.opencode/learnings/LEARNINGS.md');
const SESSION_STATE = path.join(ROOT, '.opencode/learnings/session-state.json');

const ENTRY_RE = /^## \[(LRN-\d{8}-\d{3})\]\s*(.+)$/gm;
const PATTERN_KEY_RE = /^\*\*Pattern-Key\*\*:\s*(.+)$/m;
const RECURRENCE_RE = /^\*\*Recurrence-Count\*\*:\s*(\d+)$/m;

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayCompact() {
  return today().replace(/-/g, '');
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
  const entries = [];
  let match;
  while ((match = ENTRY_RE.exec(content)) !== null) {
    const id = match[1];
    const title = match[2].trim();
    const start = match.index;
    const nextIdx = content.indexOf('\n## [LRN-', start + match[0].length);
    const block = content.slice(start, nextIdx > start ? nextIdx : undefined);
    const pkMatch = block.match(PATTERN_KEY_RE);
    if (pkMatch && pkMatch[1].trim() === patternKey) {
      const rcMatch = block.match(RECURRENCE_RE);
      return { id, title, block, start, end: nextIdx > start ? nextIdx : content.length, recurrence: rcMatch ? parseInt(rcMatch[1], 10) : 0 };
    }
  }
  return null;
}

function incrementRecurrence(content, existing) {
  const oldRecur = `**Recurrence-Count**: ${existing.recurrence}`;
  const newRecur = `**Recurrence-Count**: ${existing.recurrence + 1}`;
  // Also update Status to "recurrent" if it was "resolved" or "fixed"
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
  const raw = fs.readFileSync(SESSION_STATE, 'utf-8');
  const state = JSON.parse(raw);
  if (!state.activeLearnings.includes(id)) {
    state.activeLearnings.push(id);
  }
  state.lastTopic = title;
  fs.writeFileSync(SESSION_STATE, JSON.stringify(state, null, 2) + '\n');
}

async function prompt(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, answer => { rl.close(); resolve(answer); }));
}

async function addEntry(data) {
  let content = fs.readFileSync(LEARNINGS, 'utf-8').replace(/\r\n/g, '\n');

  // Dedup check
  const existing = findExistingByPatternKey(content, data.patternKey);
  if (existing) {
    console.log(`⚠️  Pattern-Key "${data.patternKey}" 已存在 (${existing.id})`);
    const answer = await prompt(`  递增 Recurrence-Count (当前 ${existing.recurrence})？[Y/n] `);
    if (answer.toLowerCase() !== 'n') {
      content = incrementRecurrence(content, existing);
      fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));
      console.log(`✅ ${existing.id} Recurrence-Count → ${existing.recurrence + 1}`);
      return;
    }
    console.log('  跳过更新。');
    return;
  }

  // Generate ID
  const id = nextId(content);
  const entry = formatEntry(id, data);

  // Append
  content = content.trimEnd() + '\n\n' + entry + '\n';
  fs.writeFileSync(LEARNINGS, content.replace(/\n/g, '\r\n'));

  // Session state
  updateSessionState(id, data.title);

  console.log(`✅ 已添加 ${id} ${data.title}`);
}

async function main() {
  const subcommand = process.argv[2];
  if (!subcommand || subcommand === '--help') {
    console.log(`用法:
   node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add --json '{...}'
   node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add < entry.json

JSON 字段:
  title            (必填) 条目标题
  patternKey       (必填) 去重键
  scope            (必填) project-specific | cross-project | opencode-self
  priority         (可选) high | medium | low (默认 medium)
  status           (可选) new | fixed | verified | recurrent | archived (默认 new)
  summary          (必填) 摘要
  details          (可选) 详情
  suggestedAction  (可选) 改进建议
  source           (可选) 来源
  relatedFiles     (可选) 相关文件路径`);
    return;
  }

  if (subcommand !== 'add') {
    console.error(`未知子命令: ${subcommand}`);
    process.exit(1);
  }

  let data;
  const jsonArgIndex = process.argv.indexOf('--json');
  if (jsonArgIndex >= 0) {
    data = JSON.parse(process.argv[jsonArgIndex + 1]);
  } else if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    data = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
  } else {
    console.error('请提供 --json 参数或通过 stdin 传入 JSON');
    process.exit(1);
  }

  if (!data.title || !data.patternKey || !data.scope || !data.summary) {
    console.error('缺少必填字段: title, patternKey, scope, summary');
    process.exit(1);
  }

  await addEntry(data);
}

main().catch(err => { console.error(err); process.exit(1); });
