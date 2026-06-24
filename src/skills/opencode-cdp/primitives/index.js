export { connect } from './connect.js';
export { navigate } from './navigate.js';
export { click } from './click.js';
export { fill } from './fill.js';
export { getText } from './getText.js';
export { wait } from './wait.js';
export { evaluate } from './evaluate.js';
export { screenshot } from './screenshot.js';

export const registry = {
  connect:     { params: [{ name: 'port', type: 'number', default: 9222 }], returns: '{connected, port, browser, pages, existing, userDataDir}' },
  navigate:    { params: [{ name: 'url', type: 'string' }], returns: '{title, url}' },
  click:       { params: [{ name: 'target', type: 'string|{x,y}' }, { name: 'opts', type: 'object' }], returns: '{target, x, y}' },
  fill:        { params: [{ name: 'selector', type: 'string' }, { name: 'value', type: 'string' }], returns: '{selector, value, elementType}' },
  getText:     { params: [{ name: 'selector', type: 'string?' }], returns: 'string' },
  wait:        { params: [{ name: 'condition', type: 'object|string' }, { name: 'timeout', type: 'number' }], returns: 'void' },
  evaluate:    { params: [{ name: 'expression', type: 'string' }], returns: 'any' },
  screenshot:  { params: [{ name: 'opts', type: 'object' }], returns: '{path, size}' },
};
