import { session } from '../core/session.js';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { get, projectRoot } from '../core/config.js';

function screenshotDir() {
  return get('output.screenshots') || join(projectRoot(), 'data', 'screenshots');
}

function ensureDir(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export async function screenshot(opts = {}) {
  const client = session.current();
  const {
    selector,
    fullPage = false,
    format = 'png',
    quality = 80,
    filename,
    dir = screenshotDir(),
  } = opts;

  ensureDir(dir);

  let clip;

  if (selector) {
    const coords = await client.send('Runtime.evaluate', {
      expression: `(function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, width: r.width, height: r.height, scale: 1 };
      })()`,
      returnByValue: true,
    });

    if (!coords.result?.value) {
      throw new Error(`screenshot: element "${selector}" not found`);
    }

    clip = coords.result.value;
  }

  if (fullPage && !clip) {
    const pageSize = await client.send('Runtime.evaluate', {
      expression: `(function() {
        return {
          width: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
        };
      })()`,
      returnByValue: true,
    });

    if (pageSize.result?.value) {
      clip = {
        x: 0, y: 0,
        width: pageSize.result.value.width,
        height: pageSize.result.value.height,
        scale: 1,
      };
    }
  }

  const captureParams = { format };

  if (format === 'jpeg') {
    captureParams.quality = quality;
  }

  if (clip) {
    captureParams.clip = clip;
  }

  if (fullPage && clip) {
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: Math.ceil(clip.width),
      height: Math.ceil(clip.height),
      deviceScaleFactor: 1,
      mobile: false,
      screenOrientation: { type: 'portraitPrimary', angle: 0 },
    });

    await new Promise(r => setTimeout(r, 300));
  }

  const result = await client.send('Page.captureScreenshot', captureParams);

  if (fullPage && clip) {
    await client.send('Emulation.clearDeviceMetricsOverride');
  }

  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const rnd = Math.random().toString(36).slice(2, 6);
  const fname = filename ? `${filename}.${ext}` : `screenshot-${ts}-${rnd}.${ext}`;
  const filePath = join(dir, fname);

  const buf = Buffer.from(result.data, 'base64');
  writeFileSync(filePath, buf);

  return { path: filePath, size: buf.length, format };
}
