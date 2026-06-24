import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './logger.js';

const DEFAULTS = {
  browser: {
    prefer: 'edge',
    port: 9222,
    headless: false,
    browserPath: null,
    userDataDir: null,
    startupTimeout: 15000,
  },
  output: {
    screenshots: './data/screenshots',
    downloads: './data/downloads',
    collected: './data/collected',
  },
  timeouts: {
    connect: 3000,
    navigate: 30000,
    wait: 10000,
    click: 10000,
    fill: 10000,
  },
  reconnect: {
    maxAttempts: 5,
    baseDelay: 1000,
  },
};

let _config = null;
let _projectRoot = null;

function findProjectRoot() {
  let dir = process.cwd();
  for (let i = 0; i < 10; i++) {
    if (existsSync(resolve(dir, 'opencodecdp.config.json'))) {
      return dir;
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

function loadJsonFile(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    const raw = readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function deepMerge(base, override) {
  const result = { ...base };
  for (const key of Object.keys(override)) {
    const overrideVal = override[key];
    const baseVal = base[key];
    if (overrideVal === undefined) continue;
    if (
      overrideVal !== null && baseVal !== null &&
      typeof overrideVal === 'object' && !Array.isArray(overrideVal) &&
      typeof baseVal === 'object' && !Array.isArray(baseVal)
    ) {
      result[key] = deepMerge(baseVal, overrideVal);
    } else {
      result[key] = overrideVal;
    }
  }
  return result;
}

function isRelative(p) {
  return !p.startsWith('/') && !/^[A-Z]:/i.test(p);
}

function resolvePath(p, root) {
  if (!p || !isRelative(p)) return p;
  return resolve(root, p);
}

function resolvePaths(cfg, root) {
  const resolved = { ...cfg };
  if (resolved.output) {
    for (const key of ['screenshots', 'downloads', 'collected']) {
      resolved.output[key] = resolvePath(resolved.output[key], root);
    }
  }
  if (resolved.browser?.userDataDir) {
    resolved.browser.userDataDir = resolvePath(resolved.browser.userDataDir, root);
  }
  return resolved;
}

export function loadConfig(rootOverride) {
  if (_config) return _config;
  _projectRoot = rootOverride || findProjectRoot();
  logger.info('Config', `Loading config from ${_projectRoot}`);
  const synced = loadJsonFile(resolve(_projectRoot, 'opencodecdp.config.json'));
  const local = loadJsonFile(resolve(_projectRoot, 'opencodecdp.config.local.json'));
  _config = deepMerge(DEFAULTS, deepMerge(synced || {}, local || {}));
  _config = resolvePaths(_config, _projectRoot);
  logger.info('Config', `Config loaded (root: ${_projectRoot}, local: ${!!local})`);
  return _config;
}

export function config() {
  if (!_config) return loadConfig();
  return _config;
}

export function projectRoot() {
  if (!_projectRoot) loadConfig();
  return _projectRoot || process.cwd();
}

export function reloadConfig() {
  _config = null;
  _projectRoot = null;
  return loadConfig();
}

export function get(path) {
  const cfg = config();
  const keys = path.split('.');
  let value = cfg;
  for (const key of keys) {
    if (value === null || value === undefined) return undefined;
    value = value[key];
  }
  return value;
}
