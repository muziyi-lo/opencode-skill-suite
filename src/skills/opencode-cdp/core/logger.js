import { appendFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };

// Resolve project root: walk up from script dir to find .opencode/skills/opencode-cdp/
const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDir, '../../../../');

const LOG_DIR = join(projectRoot, '.opencode', 'loggers');

const LOG_FILE = join(LOG_DIR, 'OpenCodeCDP.log');

let _logDirEnsured = false;

function ensureLogDir() {
  if (_logDirEnsured) return;
  if (!existsSync(LOG_DIR)) {
    mkdirSync(LOG_DIR, { recursive: true });
  }
  _logDirEnsured = true;
  // Set restrictive permissions on log directory (0600 equivalent where supported)
  try { chmodSync(LOG_DIR, 0o700); } catch {}
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatArgs(args) {
  if (!args.length) return '';
  return ' ' + args.map(a => {
    if (a instanceof Error) return `${a.name}: ${a.message}`;
    try { return JSON.stringify(a); } catch { return String(a); }
  }).join(' ');
}

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL] ?? LOG_LEVELS['INFO'];

// Mask CDP WebSocket URLs in log output to prevent token leakage
function sanitize(str) {
  return str.replace(/ws:\/\/127\.0\.0\.1:\d+\/devtools\/(browser|page)\/[a-f0-9-]+/gi,
    (match) => match.replace(/\/[a-f0-9-]+$/, '/***'));
}

function writeLog(level, source, message, ...args) {
  if (LOG_LEVELS[level] < currentLevel) return;
  const line = sanitize(`[${timestamp()}] [${level}] [${source}] ${message}${formatArgs(args)}`);
  process.stderr.write(line + '\n');
  try {
    ensureLogDir();
    appendFileSync(LOG_FILE, line + '\n', 'utf-8');
  } catch {}
}

export const logger = {
  debug: (source, msg, ...args) => writeLog('DEBUG', source, msg, ...args),
  info: (source, msg, ...args) => writeLog('INFO', source, msg, ...args),
  warn: (source, msg, ...args) => writeLog('WARN', source, msg, ...args),
  error: (source, msg, ...args) => writeLog('ERROR', source, msg, ...args),
};
