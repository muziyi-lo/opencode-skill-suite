import { session } from '../core/session.js';
import { get } from '../core/config.js';

export async function wait(condition, opts = {}) {
  const client = session.current();
  const timeout = opts.timeout ?? get('timeouts.wait') ?? 10000;
  const state = opts.state ?? 'visible';

  if (typeof condition === 'number') {
    await new Promise(r => setTimeout(r, condition));
    return;
  }

  if (typeof condition === 'string') {
    condition = { type: 'selector', value: condition };
  }

  const { type, value } = condition;

  switch (type) {
    case 'time':
      await new Promise(r => setTimeout(r, value || 0));
      return;
    case 'selector':
      await waitForSelector(client, value, state, timeout);
      return;
    case 'text':
      await waitForText(client, value, timeout);
      return;
    case 'url':
      await waitForUrl(client, value, timeout);
      return;
    case 'networkIdle':
      await waitForNetworkIdle(client, value || 2000, timeout);
      return;
    case 'function':
      await waitForFunction(client, value, timeout);
      return;
    default:
      throw new Error(`wait: unsupported condition type "${type}" — supports: selector, text, url, time, networkIdle, function`);
  }
}

async function waitForSelector(client, selector, state = 'visible', timeout = 10000) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    try {
      const result = await client.send('Runtime.evaluate', {
        expression: `
          (function() {
            const el = document.querySelector(${JSON.stringify(selector)});
            if (!el) return { found: false };
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            const visible = rect.width > 0 && rect.height > 0 &&
              style.display !== 'none' && style.visibility !== 'hidden';
            return { found: true, visible };
          })()
        `,
        returnByValue: true,
      });

      const data = result.result?.value;
      if (!data?.found) {
        await new Promise(r => setTimeout(r, 200));
        continue;
      }

      if (state === 'attached') return;
      if (state === 'detached' || state === 'hidden') {
        await new Promise(r => setTimeout(r, 200));
        continue;
      }
      if (state === 'visible' && data.visible) return;
    } catch {}

    await new Promise(r => setTimeout(r, 200));
  }

  throw new Error(`wait: element "${selector}" timeout (${timeout}ms, state: ${state})`);
}

async function waitForText(client, text, timeout = 10000) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    try {
      const result = await client.send('Runtime.evaluate', {
        expression: `document.body?.innerText?.includes(${JSON.stringify(text)}) || false`,
        returnByValue: true,
      });

      if (result.result?.value === true) return;
    } catch {}

    await new Promise(r => setTimeout(r, 300));
  }

  throw new Error(`wait: text "${text}" timeout (${timeout}ms)`);
}

async function waitForUrl(client, urlPart, timeout = 10000) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    try {
      const result = await client.send('Runtime.evaluate', {
        expression: `location.href.includes(${JSON.stringify(urlPart)})`,
        returnByValue: true,
      });

      if (result.result?.value === true) return;
    } catch {}

    await new Promise(r => setTimeout(r, 300));
  }

  throw new Error(`wait: URL containing "${urlPart}" timeout (${timeout}ms)`);
}

async function waitForNetworkIdle(client, idleTime = 2000, timeout = 30000) {
  let pendingRequests = 0;
  let lastActivity = Date.now();

  const onRequest = () => { pendingRequests++; lastActivity = Date.now(); };
  const onResponse = () => { pendingRequests = Math.max(0, pendingRequests - 1); lastActivity = Date.now(); };

  client.on('Network.requestWillBeSent', onRequest);
  client.on('Network.responseReceived', onResponse);
  client.on('Network.loadingFinished', onResponse);
  client.on('Network.loadingFailed', onResponse);

  try {
    await client.send('Network.enable');

    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (pendingRequests === 0 && (Date.now() - lastActivity) >= idleTime) {
        return;
      }
      await new Promise(r => setTimeout(r, 200));
    }

    throw new Error(`wait: network idle timeout (${timeout}ms)`);
  } finally {
    client.off('Network.requestWillBeSent', onRequest);
    client.off('Network.responseReceived', onResponse);
    client.off('Network.loadingFinished', onResponse);
    client.off('Network.loadingFailed', onResponse);
  }
}

async function waitForFunction(client, fnString, timeout = 10000) {
  // Reject multi-statement injection (semicolons / newlines in function body)
  if (/;|\n/.test(fnString)) {
    throw new Error('wait: function value must be a single expression (no semicolons or newlines)');
  }

  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    try {
      const result = await client.send('Runtime.evaluate', {
        // Wrap in IIFE to coerce return to boolean and prevent multi-statement execution
        expression: `!!(function(){ return (${fnString})(); })()`,
        returnByValue: true,
        awaitPromise: true,
      });

      if (result.result?.value === true) return;
    } catch {}

    await new Promise(r => setTimeout(r, 300));
  }

  throw new Error(`wait: function ${fnString.slice(0, 50)}... timeout (${timeout}ms)`);
}
