import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../');

function dbPath() {
  const home = os.homedir();
  const candidates = [
    path.join(home, '.local/share/opencode/opencode.db'),
    path.join(home, 'AppData/Local/opencode/opencode.db'),
    path.join(process.env.LOCALAPPDATA || '', 'opencode/opencode.db'),
  ];
  for (const c of candidates) {
    try { fs.accessSync(c); return c; } catch {}
  }
  return candidates[0];
}

function query(sql, db, params = {}) {
  const tmpSql = path.join(ROOT, `.opencode/.tmp/_tmp_q_${process.pid}.sql`);
  try {
    let content = '';
    for (const [k, v] of Object.entries(params)) {
      content += `.param set ${k} ${v}\n`;
    }
    content += sql;
    fs.writeFileSync(tmpSql, content, 'utf-8');
    const out = execSync(`sqlite3 -json "${db}" ".read ${tmpSql}"`, {
      encoding: 'utf-8', timeout: 15000, windowsHide: true,
    });
    return JSON.parse(out);
  } catch {
    try {
      let content = '.mode json\n';
      for (const [k, v] of Object.entries(params)) {
        content += `.param set ${k} ${v}\n`;
      }
      content += sql;
      fs.writeFileSync(tmpSql, content, 'utf-8');
      const out = execSync(`sqlite3 "${db}" ".read ${tmpSql}"`, {
        encoding: 'utf-8', timeout: 15000, windowsHide: true,
      });
      return JSON.parse(out);
    } catch (e) {
      console.error('Fallback query failed (JSON parse error):', e.message);
      return [];
    }
  } finally {
    try { fs.unlinkSync(tmpSql); } catch {}
  }
}

function esc(val) {
  if (!val) return '';
  return val.replace(/'/g, "''");
}

function main() {
  const args = process.argv.slice(2);
  const sidIdx = args.indexOf('--session-id');
  const modeIdx = args.indexOf('--mode');
  const sessionId = sidIdx >= 0 ? args[sidIdx + 1] : null;
  const mode = modeIdx >= 0 ? args[modeIdx + 1] : 'full';

  if (!sessionId) {
    process.stderr.write('用法: node session-query.mjs --session-id <id> [--mode full|meta|flow|tokens|tools]\n');
    process.exit(1);
  }

  const db = dbPath();
  const result = { session_id: sessionId };

  if (mode === 'meta' || mode === 'full') {
    const rows = query(
      `SELECT id, title, agent, directory,
              datetime(time_created/1000,'unixepoch','localtime') as created
       FROM session WHERE id=@sid`, db, { '@sid': sessionId });
    result.meta = rows[0] || null;
  }

  if (mode === 'flow' || mode === 'full') {
    result.flow = query(
      `SELECT datetime(p.time_created/1000,'unixepoch','localtime') as time,
              json_extract(p.data,'$.type') as type,
              json_extract(p.data,'$.tool') as tool,
              json_extract(p.data,'$.reason') as reason,
              substr(json_extract(p.data,'$.text'),1,200) as text
       FROM part p WHERE p.session_id=@sid
       ORDER BY p.rowid`, db, { '@sid': sessionId });
  }

  if (mode === 'tokens' || mode === 'full') {
    result.steps = query(
      `SELECT datetime(p.time_created/1000,'unixepoch','localtime') as time,
              json_extract(p.data,'$.tokens.input') as input,
              json_extract(p.data,'$.tokens.output') as output,
              json_extract(p.data,'$.tokens.reasoning') as reasoning,
              json_extract(p.data,'$.tokens.cache.read') as cache_read,
              json_extract(p.data,'$.tokens.total') as total
       FROM part p WHERE p.session_id=@sid
       AND json_extract(p.data,'$.type')='step-finish' ORDER BY p.rowid`, db, { '@sid': sessionId });
  }

  if (mode === 'tools' || mode === 'full') {
    result.tool_calls = query(
      `SELECT datetime(p.time_created/1000,'unixepoch','localtime') as time,
              json_extract(p.data,'$.type') as type,
              json_extract(p.data,'$.tool') as tool,
              json_extract(p.data,'$.state.status') as status,
              CASE WHEN json_extract(p.data,'$.type')='tool'
                THEN substr(coalesce(
                  json_extract(p.data,'$.state.input.command'),
                  json_extract(p.data,'$.state.input.filePath'),
                  json_extract(p.data,'$.state.input.name')),1,80)
                ELSE substr(json_extract(p.data,'$.text'),1,200) END as text
       FROM part p WHERE p.session_id=@sid
       AND json_extract(p.data,'$.type') IN ('tool','reasoning','text')
       ORDER BY p.rowid`, db, { '@sid': sessionId });
  }

  if (mode === 'full') {
    const cnt = query(`SELECT count(*) as cnt FROM part WHERE session_id=@sid`, db, { '@sid': sessionId });
    result.message_count = cnt[0]?.cnt || 0;
  }

  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

main();
