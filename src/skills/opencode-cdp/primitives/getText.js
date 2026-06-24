import { session } from '../core/session.js';

export async function getText(selector, opts = {}) {
  const client = session.current();
  const { full = false, includeHTML = false, maxLength = 10000 } = opts;

  const sel = selector || 'body';

  const exists = await client.send('Runtime.evaluate', {
    expression: `!!document.querySelector(${JSON.stringify(sel)})`,
    returnByValue: true,
  });

  if (!exists.result?.value) {
    throw new Error(`getText: element "${sel}" not found`);
  }

  if (includeHTML) {
    const result = await client.send('Runtime.evaluate', {
      expression: `
        (function() {
          const el = document.querySelector(${JSON.stringify(sel)});
          const html = el.outerHTML;
          return html.length > ${maxLength} ? html.slice(0, ${maxLength}) + '...' : html;
        })()
      `,
      returnByValue: true,
    });
    return result.result?.value || '';
  }

  const result = await client.send('Runtime.evaluate', {
    expression: `
      (function() {
        const el = document.querySelector(${JSON.stringify(sel)});
        const full = ${full};

        let text;
        if (full) {
          text = el.textContent || '';
        } else {
          text = el.innerText || '';
        }

        text = text.trim().replace(/\\n{3,}/g, '\\n\\n');
        if (text.length > ${maxLength}) {
          text = text.slice(0, ${maxLength}) + '... (truncated)';
        }
        return text;
      })()
    `,
    returnByValue: true,
  });

  return result.result?.value || '';
}
