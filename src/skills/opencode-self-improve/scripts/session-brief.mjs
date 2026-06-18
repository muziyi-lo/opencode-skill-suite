import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');

// ─── Helpers ───

function readSafe(p) {
  try { return fs.readFileSync(p, 'utf-8').replace(/\r\n/g, '\n'); } catch { return null; }
}

function exists(p) { try { return fs.statSync(p).isDirectory(); } catch { return false; } }

function parseFrontmatter(content) {
  const m = content.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const fields = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.+)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

// ─── LEARNINGS ───

const LRN_RE = /^## \[(LRN-\d{8}-\d{3})\]\s*(.+)$/gm;
const PK_RE = /^(?:\*\*Pattern-Key\*\*|- Pattern-Key):\s*(.+)$/m;
const PRI_RE = /^(?:\*\*Priority\*\*|- Priority):\s*(.+)$/m;
const STA_RE = /^(?:\*\*Status\*\*|- Status):\s*(.+)$/m;
const SCO_RE = /^(?:\*\*Scope\*\*|- Scope):\s*(.+)$/m;

function parseLearnings(content) {
  const entries = [];
  let m;
  LRN_RE.lastIndex = 0;
  while ((m = LRN_RE.exec(content)) !== null) {
    const start = m.index;
    const end = content.indexOf('\n## [', start + m[0].length);
    const block = content.slice(start, end > start ? end : undefined);
    entries.push({
      id: m[1],
      title: m[2].trim(),
      patternKey: block.match(PK_RE)?.[1]?.trim() || null,
      priority: block.match(PRI_RE)?.[1]?.trim().toLowerCase() || 'medium',
      status: block.match(STA_RE)?.[1]?.trim().toLowerCase() || 'new',
      scope: block.match(SCO_RE)?.[1]?.trim().toLowerCase() || 'project-specific',
    });
  }
  return entries;
}

// ─── Skills ───

function scanSkills() {
  const dir = path.join(ROOT, '.opencode/skills');
  if (!exists(dir)) return [];
  const results = [];
  for (const name of fs.readdirSync(dir)) {
    const skillDir = path.join(dir, name);
    if (!fs.statSync(skillDir).isDirectory()) continue;
    const skillPath = path.join(skillDir, 'SKILL.md');
    const metaPath = path.join(skillDir, '_meta.json');
    const content = readSafe(skillPath);
    if (content) {
      const fm = parseFrontmatter(content);
      results.push({
        name: fm.name || name,
        description: (fm.description || '').split('.')[0].slice(0, 80) + (fm.description?.length > 80 ? '…' : ''),
        version: fm.version || null,
      });
    } else {
      // Fallback: read _meta.json
      const meta = readSafe(metaPath);
      let m = {};
      if (meta) { try { m = JSON.parse(meta); } catch { m = {}; } }
      results.push({ name: m.slug || name, description: '', version: m.version || null });
    }
  }
  return results;
}

// ─── Agents ───

function scanDir(dir, label) {
  if (!exists(dir)) return [];
  const results = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const content = readSafe(path.join(dir, f));
    if (!content) { results.push({ name: f.replace(/\.md$/, ''), description: '' }); continue; }
    const fm = parseFrontmatter(content);
    results.push({
      name: fm.name || f.replace(/\.md$/, ''),
      description: (fm.description || '').split('.')[0].slice(0, 80) + (fm.description?.length > 80 ? '…' : ''),
    });
  }
  return results;
}

// ─── Constraints from AGENTS.md ───

function extractConstraints() {
  const content = readSafe(path.join(ROOT, 'AGENTS.md'));
  if (!content) return [];
  const anchor = '#### 核心约束';
  const anchorIdx = content.indexOf(anchor);
  if (anchorIdx < 0) return [];
  const tableStart = content.indexOf('|', anchorIdx + anchor.length);
  if (tableStart < 0) return [];
  // Stop at next section header (##) to avoid picking up later tables
  const tableEnd = content.indexOf('\n## ', tableStart);
  const table = content.slice(tableStart, tableEnd > tableStart ? tableEnd : undefined);
  const rows = table.match(/^\| \*\*(.+?)\*\*/gm);
  if (!rows) return [];
  return rows.map(r => {
    const m = r.match(/^\| \*\*(.+?)\*\*/);
    return m ? m[1] : null;
  }).filter(Boolean);
}

// ─── Main ───

function main() {
  const lrnContent = readSafe(path.join(ROOT, '.opencode/learnings/LEARNINGS.md'));
  const allLearnings = lrnContent ? parseLearnings(lrnContent) : [];
  const recentLearnings = allLearnings.slice(-5).reverse();

  const brief = {
    learnings: {
      total: allLearnings.length,
      recent: recentLearnings.map(e => ({
        id: e.id, title: e.title, patternKey: e.patternKey,
        priority: e.priority, status: e.status, scope: e.scope,
      })),
    },
    skills: scanSkills(),
    agents: scanDir(path.join(ROOT, '.opencode/agents'), 'agent'),
    commands: scanDir(path.join(ROOT, '.opencode/commands'), 'command'),
    constraints: extractConstraints(),
  };

  process.stdout.write(JSON.stringify(brief) + '\n');
}

main();
