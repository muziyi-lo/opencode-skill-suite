#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as primitives from './primitives/index.js';
import { isRunning, discover } from './core/browser.js';
import { session } from './core/session.js';
import { logger } from './core/logger.js';
import { loadConfig, projectRoot } from './core/config.js';

function activeSessionPath() {
  return resolve(dirname(fileURLToPath(import.meta.url)), 'data', '.active-session.json');
}

function saveActiveSession(info) {
  const file = activeSessionPath();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({
    port: info.port,
    pid: info.pid || null,
    browser: info.browser,
    connectedAt: Date.now(),
  }, null, 2), 'utf-8');
}

function loadActiveSession() {
  try {
    const file = activeSessionPath();
    if (!existsSync(file)) return null;
    return JSON.parse(readFileSync(file, 'utf-8'));
  } catch {
    return null;
  }
}

const [cmd, ...rest] = process.argv.slice(2);

const HELP = `
OpenCodeCDP — CDP Browser Control

Usage: node cli.js <command> [args]

Connection:
  connect [port] [--browser=edge|chrome]  Connect to browser (auto-discover or launch)

Control:
  navigate <url>            Navigate to URL
  click <target>            Click element (selector/text/coordinates)
  fill <sel> <value>        Fill form field
  text [selector]           Read page text
  wait <selector> [ms]      Wait for condition
  eval <js>                 Execute JavaScript
  screenshot [name]         Take screenshot

Automations:
  run <name> [args]         Run an automation script (--key=val for opts)

Help:
  help                      Show this help
`;

function parseArgs(rest) {
  const args = [];
  const opts = {};
  for (const arg of rest) {
    if (arg.startsWith('--')) {
      const [key, val] = arg.slice(2).split('=');
      opts[key] = val ?? true;
    } else {
      args.push(arg);
    }
  }
  return { args, opts };
}

async function ensureSession() {
  if (session.connected) return;

  const active = loadActiveSession();
  if (active?.port) {
    const port = parseInt(active.port);
    if (await isRunning(port)) {
      const info = await discover(port);
      await session.connectBrowser(info.wsUrl, port);
      return;
    }
  }

  const { get } = await import('./core/config.js');
  const port = get('browser.port') ?? 9222;
  if (port !== active?.port && await isRunning(port)) {
    const info = await discover(port);
    await session.connectBrowser(info.wsUrl, port);
    return;
  }

  throw new Error(`Port ${port} has no running browser. Run: node cli.js connect --browser=edge|chrome`);
}

async function main() {
  loadConfig();
  logger.info('CLI', `Start — command: ${cmd || 'help'}, args: [${rest.join(', ')}]`);

  if (!cmd || cmd === 'help') {
    console.log(HELP);
    logger.info('CLI', 'Exit — help displayed');
    return;
  }

  const { args, opts } = parseArgs(rest);
  const startTime = Date.now();

  try {
    const noSessionCmds = ['connect'];
    if (!noSessionCmds.includes(cmd)) {
      await ensureSession();
    }

    switch (cmd) {
      case 'connect': {
        const result = await primitives.connect({
          port: parseInt(args[0]) || opts.port || undefined,
          browser: opts.browser || undefined,
        });
        saveActiveSession(result);
        console.log(result);
        logger.info('CLI', `Connected — port: ${result.port}, browser: ${result.browser}`);
        try {
          const vResp = await fetch('http://127.0.0.1:' + result.port + '/json/version');
          const v = await vResp.json();
          console.log('Browser:', v.Browser);
        } catch {}
        break;
      }

      case 'navigate':
        console.log(await primitives.navigate(args[0], { timeout: parseInt(opts.timeout) || undefined }));
        logger.info('CLI', `Navigated to: ${args[0]}`);
        break;

      case 'click':
        console.log(await primitives.click(args[0], { type: opts.type || 'click' }));
        logger.info('CLI', `Clicked: ${args[0]}`);
        break;

      case 'fill':
        console.log(await primitives.fill(args[0], args[1], { submit: opts.submit === 'true' }));
        logger.info('CLI', `Filled: ${args[0]}`);
        break;

      case 'text':
        console.log(await primitives.getText(args[0] || 'body'));
        break;

      case 'wait': {
        const ms = parseInt(args[1]) || parseInt(args[0]) || undefined;
        const selector = isNaN(parseInt(args[0])) ? args[0] : undefined;
        if (ms && selector) {
          await primitives.wait({ type: 'selector', value: selector }, { timeout: ms });
        } else if (ms) {
          await primitives.wait(ms);
        } else {
          await primitives.wait({ type: 'selector', value: args[0] });
        }
        logger.info('CLI', `Waited: ${args[0] || ms}ms`);
        console.log('OK');
        break;
      }

      case 'screenshot':
        console.log(await primitives.screenshot({
          filename: args[0] || undefined,
          fullPage: opts.full === 'true',
        }));
        logger.info('CLI', 'Screenshot taken');
        break;

      case 'eval':
        console.log(await primitives.evaluate(args.join(' ')));
        logger.info('CLI', 'JS evaluated');
        break;

      case 'run': {
        const name = args[0];
        if (!name) throw new Error('run: automation name required');
        // Prevent path traversal: only allow [a-zA-Z0-9_-]
        if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error('run: invalid automation name (use only letters, digits, underscore, hyphen)');
        const root = projectRoot();
        const modPath = resolve(root, `./automations/${name}.js`);
        if (!modPath.startsWith(root + '/') && !modPath.startsWith(root + '\\')) {
          throw new Error('run: automation must be within project directory');
        }
        const mod = await import(`file://${modPath.replace(/\\/g, '/')}`);
        if (typeof mod.default !== 'function') throw new Error(`run: ${name} has no default export`);
        const result = await mod.default({ ...opts, _: args.slice(1) });
        console.log(JSON.stringify(result, null, 2));
        logger.info('CLI', `Automation ${name} completed`);
        break;
      }

      default:
        logger.warn('CLI', `Unknown command: ${cmd}`);
        console.error(`Unknown command: ${cmd}`);
        console.log(HELP);
        process.exit(1);
    }
  } catch (err) {
    logger.error('CLI', `Command failed: ${cmd}`, err);
    console.error('Error:', err.message);
    if (opts.verbose) console.error(err.stack);
    setTimeout(() => process.exit(1), 100);
  }

  await session.closeAll().catch(() => {});
  const elapsed = Date.now() - startTime;
  logger.info('CLI', `Exit — ${cmd} completed in ${elapsed}ms`);
}

process.on('uncaughtException', (err) => {
  if (err.message?.includes('Assertion failed') || err.message?.includes('handle->flags')) return;
  logger.error('CLI', 'Uncaught exception', err);
  console.error('Uncaught exception:', err.message);
});

main();
