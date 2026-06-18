import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

function usage() {
  console.error('用法:');
  console.error('  node diagnose.mjs --session-id <ses_xxx>             诊断全量');
  console.error('  node diagnose.mjs --session-id <ses_xxx> --summary   仅摘要');
  console.error('  node diagnose.mjs --session-id <ses_xxx> --db <path> 指定数据库路径');
  process.exit(1);
}

function findDbPath() {
  const home = os.homedir();
  const candidates = [
    path.join(home, '.local/share/opencode/opencode.db'),
    path.join(home, 'AppData/Local/opencode/opencode.db'),
    path.join(home, 'Library/Application Support/opencode/opencode.db'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

function esc(val) {
  if (!val || typeof val !== 'string') return '';
  return val.replace(/'/g, "''");
}

function query(dbPath, sql) {
  // Use stdin redirection to avoid shell quoting issues on Windows
  const tmpFile = path.join(os.tmpdir(), 'opencode-q-' + Date.now() + '.sql');
  const outFile = path.join(os.tmpdir(), 'opencode-o-' + Date.now() + '.txt');
  try {
    fs.writeFileSync(tmpFile, sql, 'utf-8');
    execSync('sqlite3 "' + dbPath + '" < "' + tmpFile + '" > "' + outFile + '"', { shell: 'cmd.exe', timeout: 15000 });
    if (fs.existsSync(outFile)) {
      return fs.readFileSync(outFile, 'utf-8').trim();
    }
    return '';
  } catch {
    return '';
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
    try { fs.unlinkSync(outFile); } catch {}
  }
}

// ── Analysis signals ──

const SIGNALS = [
  { name: 'correction', pattern: /你在绕|你知道.*吗|你在干|等等[，,]/ },
  { name: 'give-up', pattern: /搞不定|抱歉|sorry|can't|cannot|无能为力/ },
  { name: 'frustrated', pattern: /你到底怎么了|你在绕什么|你究竟在绕/ },
];

function analyzeParts(parts) {
  const events = [];
  let frustratedCount = 0;

  for (const p of parts) {
    const data = p.data;
    if (!data || !data.type) continue;

    const text = data.text || '';
    const tool = data.tool || '';
    const state = data.state || {};
    const status = state.status || '';
    const output = state.output || '';

    // User messages with frustration signals
    if (data.type === 'text') {
      for (const sig of SIGNALS) {
        if (sig.pattern.test(text)) {
          const isFrustrated = sig.name === 'frustrated';
          if (isFrustrated) frustratedCount++;
          events.push({
            time: p.time_created,
            type: sig.name,
            detail: text.slice(0, 150),
            severity: isFrustrated ? 'high' : 'medium',
          });
        }
      }
    }

    // Tool timeout
    if (data.type === 'tool' && (status === 'error' || /timeout/i.test(output))) {
      events.push({
        time: p.time_created,
        type: 'tool-failure',
        detail: `${tool}: ${output.slice(0, 120)}`,
        severity: 'high',
      });
    }

    // AI give-up in reasoning
    if (data.type === 'reasoning' && /搞不定|抱歉|绕了|暴力尝试/i.test(text)) {
      events.push({
        time: p.time_created,
        type: 'give-up',
        detail: text.slice(0, 150),
        severity: 'high',
      });
    }
  }

  return { events, frustratedCount };
}

function detectEscalation(parts) {
  const toolSequence = [];
  for (const p of parts) {
    if (p.data && p.data.type === 'tool' && p.data.tool) {
      toolSequence.push({ time: p.time_created, tool: p.data.tool });
    }
  }

  const clusters = [];
  for (let i = 0; i + 4 <= toolSequence.length; i++) {
    const window = toolSequence.slice(i, i + 4);
    const unique = new Set(window.map(t => t.tool));
    if (unique.size >= 3) {
      const prevCluster = clusters[clusters.length - 1];
      if (!prevCluster || window[3].time - prevCluster.time > 30000) {
        clusters.push({ time: window[3].time, tools: [...unique], detail: `${unique.size} 种工具连续尝试` });
      }
    }
  }
  return clusters;
}

function readAgentsConstraints(projectDir) {
  const agentsPath = path.join(projectDir, 'AGENTS.md');
  if (!fs.existsSync(agentsPath)) return [];
  const content = fs.readFileSync(agentsPath, 'utf-8');
  const lines = content.split('\n');
  let inTable = false;
  const constraints = [];
  for (const line of lines) {
    if (line.includes('## 核心约束') || line.includes('### 核心约束')) { inTable = true; continue; }
    if (inTable && line.startsWith('| **')) {
      const match = line.match(/\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|/);
      if (match) constraints.push({ name: match[1], rule: match[2] });
    }
    if (inTable && (line.startsWith('##') || line.startsWith('---'))) break;
  }
  return constraints;
}

function mapViolations(events, escalations, frustratedCount, constraints) {
  const violated = [];

  if (frustratedCount >= 2) {
    violated.push({ constraint: '分步确认', reason: `用户连续纠正 ${frustratedCount} 次，AI 未停下确认方向` });
  }
  if (events.some(e => e.type === 'tool-failure') && frustratedCount === 0) {
    if (!violated.find(v => v.constraint === '分步确认')) {
      violated.push({ constraint: '分步确认', reason: '工具调用失败后未验证中间结果即继续下一步' });
    }
  }
  if (events.some(e => e.type === 'give-up')) {
    violated.push({ constraint: '全局审视', reason: '暴力尝试多个方案后放弃，未回头重新理解问题' });
  }
  if (events.some(e => e.type === 'frustrated') && !violated.find(v => v.constraint === '全局审视')) {
    violated.push({ constraint: '全局审视', reason: '用户反复质疑，AI 仍未先理解全局再行动' });
  }

  return violated;
}

function main() {
  const args = process.argv.slice(2);
  const sessionId = args.includes('--session-id') ? args[args.indexOf('--session-id') + 1] : null;
  const isSummary = args.includes('--summary');
  const dbOverride = args.includes('--db') ? path.resolve(args[args.indexOf('--db') + 1]) : null;

  if (!sessionId || sessionId.startsWith('--')) usage();

  const dbPath = dbOverride || findDbPath();
  if (!fs.existsSync(dbPath)) {
    console.error(JSON.stringify({ pass: false, error: `数据库不存在: ${dbPath}` }));
    process.exit(1);
  }

  // 1. Session metadata (query each field separately to avoid separator issues)
  const safeId = esc(sessionId);
  const sid = query(dbPath, `SELECT id FROM session WHERE id='${safeId}'`);
  const title = query(dbPath, `SELECT title FROM session WHERE id='${safeId}'`);
  const timeCreated = query(dbPath, `SELECT datetime(time_created/1000,'unixepoch','localtime') FROM session WHERE id='${safeId}'`);
  const agent = query(dbPath, `SELECT agent FROM session WHERE id='${safeId}'`);
  const directory = query(dbPath, `SELECT directory FROM session WHERE id='${safeId}'`);

  if (!sid) {
    console.error(JSON.stringify({ pass: false, error: `会话 ${sessionId} 不存在` }));
    process.exit(1);
  }

  // 2. Count parts
  const countRow = query(dbPath, `SELECT COUNT(*) FROM part WHERE session_id='${safeId}'`);
  const totalParts = parseInt(countRow || '0', 10);

  // 3. Get all parts
  const partsRaw = query(dbPath,
    `SELECT time_created, data FROM part WHERE session_id='${safeId}' ORDER BY time_created`
  );

  // 4. Parse parts (sqlite3 default: first column before first | is time, rest is JSON data)
  const parts = [];
  if (partsRaw) {
    for (const line of partsRaw.split('\n').filter(Boolean)) {
      const sepIdx = line.indexOf('|');
      if (sepIdx === -1) continue;
      const timeStr = line.slice(0, sepIdx);
      const dataStr = line.slice(sepIdx + 1);
      try {
        const parsed = JSON.parse(dataStr);
        parts.push({ time_created: parseInt(timeStr, 10), data: parsed });
      } catch { /* skip unparseable */ }
    }
  }

  // 5. Analyze
  const { events, frustratedCount } = analyzeParts(parts);
  const escalations = detectEscalation(parts);

  // 6. Read constraints
  const constraints = readAgentsConstraints(directory);

  // 7. Map violations
  const violations = mapViolations(events, escalations, frustratedCount, constraints);

  // 8. Output
  if (isSummary) {
    const result = {
      pass: violations.length === 0 && frustratedCount === 0,
      session: `${sid.slice(0, 24)}... | ${title}`,
      highSignals: events.filter(e => e.severity === 'high').length,
      corrections: frustratedCount,
      violations: violations.map(v => v.constraint),
      agent,
    };
    console.log(JSON.stringify(result, null, 2));
  } else {
    const report = {
      pass: violations.length === 0,
      session: { id: sid, title, time: timeCreated, agent, directory, totalParts },
      signals: events.slice(0, 20),
      corrections: frustratedCount,
      escalations: escalations.slice(0, 5),
      constraints: { defined: constraints, violated: violations },
    };
    console.log(JSON.stringify(report, null, 2));
  }
}

main();
