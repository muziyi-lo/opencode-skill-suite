import { discover, isRunning, launch } from '../core/browser.js';
import { get } from '../core/config.js';

export async function connect(opts = {}) {
  const port = opts.port ?? get('browser.port') ?? 9222;
  const { port: _, ...launchOpts } = opts;

  let browserResult;

  if (await isRunning(port)) {
    browserResult = await discover(port);
    browserResult.port = port;
    browserResult.existing = true;
  } else {
    browserResult = await launch({ port, ...launchOpts });
  }

  // Do NOT open WebSocket connections here.
  // connect only verifies the browser is reachable via HTTP endpoint.
  // Page sessions are lazily created by navigate/click/etc via ensureSession().
  return {
    connected: true,
    port,
    browser: browserResult.browser || 'Unknown',
    pages: '(use navigate/click/etc)',
    existing: browserResult.existing || false,
    userDataDir: browserResult.userDataDir,
  };
}
