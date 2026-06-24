// CDP Automation Template
// Usage: node cli.js run template --key=value
//
// The default export receives opts = { key: 'value', _: [remaining args] }
// Available primitives: import from '../primitives/index.js'

import { navigate, click, fill, getText, wait, screenshot, evaluate } from '../primitives/index.js';

export default async function (opts) {
  // Example: navigate to a URL, wait for content, take a screenshot
  await navigate('https://example.com');
  await wait({ type: 'selector', value: 'h1' });
  const text = await getText('h1');
  const shot = await screenshot({ filename: 'template-demo' });

  return {
    title: text?.trim(),
    screenshot: shot.path,
    opts, // passed-through CLI arguments
  };
}
