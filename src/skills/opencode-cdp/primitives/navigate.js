import { session } from '../core/session.js';
import { get } from '../core/config.js';

export async function navigate(url, opts = {}) {
  const timeout = opts.timeout ?? get('timeouts.navigate') ?? 30000;

  if (!url || typeof url !== 'string') {
    throw new Error('navigate: url parameter is required');
  }

  if (!/^(https?|file):\/\//i.test(url)) {
    url = 'https://' + url;
  }

  const result = await session.navigate(url, timeout);

  return {
    title: result.title || '',
    url: result.url || url,
    frameId: result.frameId || '',
  };
}
