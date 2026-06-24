import { session } from '../core/session.js';
import { get } from '../core/config.js';

export async function click(target, opts = {}) {
  const client = session.current();
  const type = opts.type ?? 'click';
  const timeout = opts.timeout ?? get('timeouts.click') ?? 10000;
  const button = opts.button ?? 'left';

  let x, y, selectorDesc;

  if (typeof target === 'object' && 'x' in target && 'y' in target) {
    x = target.x;
    y = target.y;
    selectorDesc = `(${x}, ${y})`;
  } else if (typeof target === 'string') {
    const coords = await getElementCenter(client, target, timeout);
    x = coords.x;
    y = coords.y;
    selectorDesc = target;
  } else {
    throw new Error('click: target must be a CSS selector string, text, or {x, y} coordinates');
  }

  await client.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved', x, y,
  });

  const clickCount = type === 'dblclick' ? 2 : 1;

  await client.send('Input.dispatchMouseEvent', {
    type: 'mousePressed', x, y, button, clickCount,
  });

  await new Promise(r => setTimeout(r, type === 'dblclick' ? 80 : 50));

  await client.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', x, y, button, clickCount,
  });

  if (type === 'contextmenu') {
    await client.send('Input.dispatchMouseEvent', {
      type: 'contextMenu', x, y,
    });
  }

  // Touch event fallback for pages using PointerEvent / TouchEvent
  if (opts.touch) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x, y }],
    });
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd', touchPoints: [],
    });
  }

  // Wait for navigation if click triggered a page change
  if (opts.expectNavigation) {
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, opts.expectNavigation === true ? 5000 : opts.expectNavigation);
      const onLoad = () => { clearTimeout(timeout); resolve(); };
      client.once('Page.loadEventFired', onLoad);
    });
  }

  return { target: selectorDesc, x, y, type };
}

async function getElementCenter(client, target, timeout) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    let result = await client.send('Runtime.evaluate', {
      expression: `
        (function() {
          let el = null;
          try { el = document.querySelector(${JSON.stringify(target)}); } catch(e) {}

          if (!el) {
            // Prioritize interactive elements, cap at 1000 to prevent slowdown on huge pages
            const all = document.querySelectorAll('a, button, input[type=submit], input[type=button], [role=button], label');
            if (!all.length) {
              const alt = document.querySelectorAll('span, div, li, p, h1, h2, h3, h4, h5, h6');
              for (let i = 0; i < Math.min(alt.length, 1000); i++) {
                const e = alt[i];
                const text = (e.textContent || '').trim();
                if (text === ${JSON.stringify(target)} || text.includes(${JSON.stringify(target)})) {
                  const style = getComputedStyle(e);
                  const rect = e.getBoundingClientRect();
                  if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
                    el = e;
                    break;
                  }
                }
              }
            }
            for (let i = 0; i < Math.min(all.length, 1000); i++) {
              if (el) break;
              const e = all[i];
              const text = (e.textContent || '').trim();
              if (text === ${JSON.stringify(target)} || text.includes(${JSON.stringify(target)})) {
                const style = getComputedStyle(e);
                const rect = e.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
                  el = e;
                }
              }
            }
          }

          if (!el) return null;

          const rect = el.getBoundingClientRect();
          return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            tag: el.tagName.toLowerCase(),
            text: (el.textContent || '').trim().slice(0, 50),
            visible: rect.width > 0 && rect.height > 0,
          };
        })()
      `,
      returnByValue: true,
    });

    const info = result.result?.value;
    if (info && info.visible) {
      return { x: info.x, y: info.y };
    }

    await new Promise(r => setTimeout(r, 200));
  }

  const diagResult = await client.send('Runtime.evaluate', {
    expression: `
      (function() {
        const target = ${JSON.stringify(target)};
        const exists = !!document.querySelector(target);
        const bodyText = (document.body?.innerText || '').includes(target);
        return { selectorExists: exists, textInBody: bodyText };
      })()
    `,
    returnByValue: true,
  });

  const diag = diagResult.result?.value || {};
  let hint = '';
  if (!diag.selectorExists && !diag.textInBody) {
    hint = ' (selector not found, no matching text on page)';
  } else if (diag.selectorExists) {
    hint = ' (selector exists but may be invisible)';
  } else if (diag.textInBody) {
    hint = ' (text exists but hidden in non-visible elements)';
  }

  throw new Error(`click: clickable element "${target}" not found${hint} (${timeout}ms)`);
}
