import { existsSync, mkdirSync } from 'node:fs';
import { execFileSync, execSync } from 'node:child_process';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { get, projectRoot } from './config.js';
import { logger } from './logger.js';

const BROWSER_CANDIDATES = [
  { name: 'edge', paths: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    `${process.env.LOCALAPPDATA}\\Microsoft\\Edge\\Application\\msedge.exe`,
  ]},
  { name: 'edge', paths: [
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    `${process.env.HOME}/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`,
  ]},
  { name: 'edge', paths: [
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
    '/opt/microsoft/msedge/msedge',
    '/snap/bin/microsoft-edge',
  ]},
  { name: 'chrome', paths: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  ]},
  { name: 'chrome', paths: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    `${process.env.HOME}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
  ]},
  { name: 'chrome', paths: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/opt/google/chrome/chrome',
    '/snap/bin/chromium',
    '/snap/bin/chromium-browser',
  ]},
];

export function findBrowserBinary(prefer = 'edge') {
  const ordered = prefer === 'chrome'
    ? BROWSER_CANDIDATES.filter(c => c.name === 'chrome').concat(BROWSER_CANDIDATES.filter(c => c.name !== 'chrome'))
    : BROWSER_CANDIDATES;

  for (const candidate of ordered) {
    for (const p of candidate.paths) {
      if (existsSync(p)) {
        return { name: candidate.name, path: p };
      }
    }
  }

  const names = process.platform === 'win32'
    ? ['msedge', 'chrome']
    : ['microsoft-edge', 'google-chrome', 'edge', 'chrome'];

  for (const name of names) {
    try {
      const whichCmd = process.platform === 'win32' ? 'where' : 'which';
      const result = execFileSync(whichCmd, [name], { encoding: 'utf8', timeout: 3000 });
      const path = result.trim().split('\n')[0].trim();
      if (path) {
        const browserName = name.includes('edge') || name === 'msedge' ? 'edge' : 'chrome';
        return { name: browserName, path };
      }
    } catch {}
  }

  return null;
}

export async function discover(port) {
  const effectivePort = port ?? get('browser.port') ?? 9222;
  logger.info('Browser', `Discovering browser at port ${effectivePort}`);
  const url = `http://127.0.0.1:${effectivePort}/json/version`;

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(get('timeouts.connect') ?? 3000) });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error(`Cannot connect to 127.0.0.1:${effectivePort} — browser not running or CDP debug port not enabled`);
    }
    throw new Error(`Browser connection failed (127.0.0.1:${effectivePort}): ${err.message}`);
  }

  if (!response.ok) {
    let detail = '';
    try { detail = ': ' + (await response.text()).slice(0, 200); } catch {}
    throw new Error(`Browser CDP endpoint returned HTTP ${response.status}${detail}`);
  }

  const data = await response.json();

  if (!data.webSocketDebuggerUrl) {
    throw new Error(`No webSocketDebuggerUrl found. Confirm browser launched with --remote-debugging-port=${effectivePort}`);
  }

  return {
    wsUrl: data.webSocketDebuggerUrl,
    webSocketDebuggerUrl: data.webSocketDebuggerUrl,
    browser: data.Browser || 'Unknown',
    userDataDir: null,
  };
}

export async function isRunning(port) {
  try {
    const effectivePort = port ?? get('browser.port') ?? 9222;
    const url = `http://127.0.0.1:${effectivePort}/json/version`;
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
}

export async function launch(opts = {}) {
  const browserType = opts.browser ?? get('browser.prefer') ?? 'edge';
  logger.info('Browser', `Launching ${browserType} browser on port ${opts.port || get('browser.port') || 9222}`);

  const {
    port = get('browser.port') ?? 9222,
    userDataDir = get('browser.userDataDir') ?? undefined,
    headless = get('browser.headless') ?? false,
    startupTimeout = get('browser.startupTimeout') ?? 15000,
    browserPath = get('browser.browserPath') ?? undefined,
    incognito = get('browser.incognito') ?? false,
  } = opts;

  if (await isRunning(port)) {
    const info = await discover(port);
    return {
      pid: null, port,
      browser: info.browser,
      userDataDir: info.userDataDir,
      wsUrl: info.webSocketDebuggerUrl,
      existing: true,
    };
  }

  let binaryPath;
  let binaryName;
  if (browserPath) {
    if (!existsSync(browserPath)) {
      throw new Error(`Browser path not found: ${browserPath}`);
    }
    binaryPath = browserPath;
    binaryName = browserPath.toLowerCase().includes('edge') ? 'edge' : 'chrome';
  } else {
    const binary = findBrowserBinary(browserType);
    if (!binary) {
      throw new Error(
        `Cannot find ${browserType === 'edge' ? 'Edge' : 'Chrome'} browser.\n` +
        `Please install Edge/Chrome or specify via browserPath config.`
      );
    }
    binaryPath = binary.path;
    binaryName = binary.name;
  }

  const defaultProfile = resolve(projectRoot(), 'data', 'browser-profile', binaryName);
  if (!incognito && !existsSync(defaultProfile)) {
    mkdirSync(defaultProfile, { recursive: true });
  }
  const profileDir = userDataDir || defaultProfile;

  const args = [
    `--remote-debugging-port=${port}`,
    `--remote-allow-origins=ws://127.0.0.1:${port}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-default-apps',
    '--hide-crash-restore-bubble',
  ];

  if (incognito) {
    args.push('--incognito');
  } else {
    args.push(`--user-data-dir=${profileDir}`);
  }

  if (headless) {
    args.push('--headless=new');
  }

  if (binaryName === 'edge') {
    args.push('--ms-disable-features=msEdgeBHO');
  }

  // Launch browser as a fully independent background process.
  // On Windows, use Start-Process to detach from the parent process tree,
  // so Chrome survives after the Node process (bash tool) exits.
  let childPid = null;
  let stderr = '';

  if (process.platform === 'win32') {
    const argList = args.map(a => `"${a.replace(/"/g, '\\"')}"`).join(',');
    const psCmd = `Start-Process -FilePath "${binaryPath}" -ArgumentList ${argList} -WindowStyle Minimized -PassThru | Select-Object -ExpandProperty Id`;
    try {
      const pidStr = execSync(psCmd, { shell: 'powershell.exe', encoding: 'utf8', timeout: 10000 }).trim();
      childPid = parseInt(pidStr, 10);
    } catch (err) {
      stderr = `Start-Process failed: ${err.message}`;
    }
  } else {
    const child = spawn(binaryPath, args, {
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.unref();
    childPid = child.pid;
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', (err) => { stderr += `\n[spawn error] ${err.message}`; });
  }

  const startTime = Date.now();
  while (Date.now() - startTime < startupTimeout) {
    try {
      const info = await discover(port);
      return {
        pid: childPid, port,
        browser: info.browser,
        userDataDir: profileDir,
        wsUrl: info.webSocketDebuggerUrl,
        process: null, // independent process, no handle
        existing: false,
      };
    } catch {
      await new Promise(r => setTimeout(r, headless ? 100 : 300));
    }
  }

  throw new Error(
    `Browser startup timeout (${startupTimeout}ms)\n` +
    `stderr: ${stderr.slice(-500) || '(no output)'}\n` +
    `Confirm ${binaryPath} can launch normally`
  );
}

export async function connect(opts = {}) {
  const { port = get('browser.port') ?? 9222, ...launchOpts } = opts;

  if (await isRunning(port)) {
    const info = await discover(port);
    return { ...info, port, pid: null, existing: true };
  }

  return launch({ ...launchOpts, port });
}
