import { session } from '../core/session.js';
import { get } from '../core/config.js';

export async function fill(selector, value, opts = {}) {
  const client = session.current();
  const clear = opts.clear ?? true;
  const submit = opts.submit ?? false;
  const timeout = opts.timeout ?? get('timeouts.fill') ?? 10000;
  const mode = opts.mode ?? 'replace';

  if (!selector) throw new Error('fill: selector is required');
  if (value === undefined || value === null) throw new Error('fill: value is required');

  const elemInfo = await getElementInfo(client, selector, timeout);

  if (!elemInfo) {
    throw new Error(`fill: element "${selector}" not found`);
  }

  if (!elemInfo.editable) {
    throw new Error(`fill: element "${selector}" is not editable (tag: ${elemInfo.tag}, type: ${elemInfo.inputType})`);
  }

  await focusElement(client, selector);

  if (mode === 'type') {
    await typeChars(client, value, clear);
  } else if (mode === 'framework') {
    // Set value via native setter, then simulate typing for framework reactivity
    await setValue(client, selector, value, clear ? 'set' : 'append', elemInfo);
    await typeChars(client, value.slice(-3), false); // type last 3 chars for React/Vue event hooks
  } else {
    const setMode = mode === 'append' ? 'append' : clear ? 'set' : 'append';
    await setValue(client, selector, value, setMode, elemInfo);
  }

  if (submit) {
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13,
    });
    await new Promise(r => setTimeout(r, 50));
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13,
    });
  }

  return { selector, value, elementType: elemInfo.tag };
}

async function getElementInfo(client, selector, timeout) {
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    const result = await client.send('Runtime.evaluate', {
      expression: `
        (function() {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return null;
          const tag = el.tagName?.toLowerCase() || '';
          const type = el.type || '';
          const isContentEditable = el.isContentEditable || el.getAttribute('contenteditable') === 'true';
          const editable = tag === 'input' || tag === 'textarea' || isContentEditable || tag === 'select';
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return {
            tag, inputType: type, isContentEditable,
            isSelect: tag === 'select',
            isCheckbox: tag === 'input' && (type === 'checkbox' || type === 'radio'),
            editable, visible: rect.width > 0 && rect.height > 0 && style.display !== 'none',
            disabled: !!(el.disabled || el.readOnly),
          };
        })()
      `,
      returnByValue: true,
    });

    const info = result.result?.value;
    if (info) {
      if (info.disabled) throw new Error(`fill: element "${selector}" is disabled/readonly`);
      return info;
    }
    await new Promise(r => setTimeout(r, 200));
  }
  return null;
}

async function focusElement(client, selector) {
  const coords = await client.send('Runtime.evaluate', {
    expression: `(function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2 };
    })()`,
    returnByValue: true,
  });

  const pos = coords.result?.value;
  if (pos) {
    await client.send('Input.dispatchMouseEvent', {
      type: 'mousePressed', x: pos.x, y: pos.y, button: 'left', clickCount: 1,
    });
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased', x: pos.x, y: pos.y, button: 'left', clickCount: 1,
    });
  }

  await client.send('Runtime.evaluate', {
    expression: `document.querySelector(${JSON.stringify(selector)})?.focus()`,
  });
}

async function setValue(client, selector, value, mode, elemInfo) {
  const escapedValue = JSON.stringify(value);

  if (elemInfo.isSelect) {
    await client.send('Runtime.evaluate', {
      expression: `(function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return;
        for (const opt of el.options) {
          if (opt.value === ${escapedValue} || opt.textContent.trim() === ${escapedValue}) {
            opt.selected = true;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return;
          }
        }
      })()`,
    });
    return;
  }

  if (elemInfo.isCheckbox) {
    const checked = value === 'true' || value === '1' || value === 'checked';
    await client.send('Runtime.evaluate', {
      expression: `(function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return;
        el.checked = ${checked};
        el.dispatchEvent(new Event('change', { bubbles: true }));
      })()`,
    });
    return;
  }

  const nativeSetterExpr = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return;
      const value = ${escapedValue};
      const mode = ${JSON.stringify(mode)};

      const inputSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      const textareaSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;

      if (mode === 'append') {
        if (el.tagName === 'INPUT' && inputSetter) inputSetter.call(el, el.value + value);
        else if (el.tagName === 'TEXTAREA' && textareaSetter) textareaSetter.call(el, el.value + value);
        else if (el.isContentEditable) el.textContent += value;
        else el.value += value;
      } else {
        if (el.tagName === 'INPUT' && inputSetter) inputSetter.call(el, value);
        else if (el.tagName === 'TEXTAREA' && textareaSetter) textareaSetter.call(el, value);
        else if (el.isContentEditable) el.textContent = value;
        else el.value = value;
      }

      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`;

  await client.send('Runtime.evaluate', { expression: nativeSetterExpr });
}

async function typeChars(client, text, clearFirst) {
  if (clearFirst) {
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'a', code: 'KeyA',
      modifiers: 2, windowsVirtualKeyCode: 65,
    });
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: 'a', code: 'KeyA',
      modifiers: 2, windowsVirtualKeyCode: 65,
    });
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46,
    });
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46,
    });
  }

  // Use insertText for bulk insertion (much faster than per-char key events)
  if (text.length > 5) {
    await client.send('Input.insertText', { text });
    // Fire input/change events so framework reacts
    await client.send('Runtime.evaluate', {
      expression: `(function() {
        const el = document.activeElement;
        if (el) {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      })()`,
    });
    return;
  }

  for (const char of text) {
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: char, text: char,
    });
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: char, text: char,
    });
    await new Promise(r => setTimeout(r, 10));
  }
}
