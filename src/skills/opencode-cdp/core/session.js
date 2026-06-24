import { CdpClient } from './cdp-client.js';

class Session {
  #browserClient = null;
  #pages = new Map();
  #currentPageId = null;
  #pageInfos = new Map();
  #browserWsUrl = null;
  #port = 9222;

  get connected() {
    return this.#browserClient?.connected ?? false;
  }

  async connectBrowser(browserWsUrl, port = 9222) {
    this.#browserWsUrl = browserWsUrl;
    this.#port = port;

    const client = new CdpClient();
    await client.connect(browserWsUrl);
    this.#browserClient = client;

    client.on('Target.attachedToTarget', (params) => this.#onTargetAttached(params));
    client.on('Target.detachedFromTarget', (params) => this.#onTargetDetached(params));
    client.on('Target.targetInfoChanged', (params) => this.#onTargetInfoChanged(params));

    await this.#refreshAndAttachPages();
    return client;
  }

  async connectFromBrowserResult(browserResult) {
    return this.connectBrowser(browserResult.wsUrl, browserResult.port || 9222);
  }

  current() {
    if (!this.#currentPageId) {
      throw new Error('No active page. Call navigate() or selectPage() first.');
    }
    const client = this.#pages.get(this.#currentPageId);
    if (!client) throw new Error('Current page disconnected');
    if (!client.connected) throw new Error('Current page connection lost');
    return client;
  }

  browser() {
    if (!this.#browserClient) throw new Error('Not connected to browser. Call connectBrowser() first.');
    return this.#browserClient;
  }

  list() {
    return [...this.#pageInfos.values()];
  }

  currentInfo() {
    if (!this.#currentPageId) return null;
    return this.#pageInfos.get(this.#currentPageId) || null;
  }

  switch(id) {
    const client = this.#pages.get(id);
    if (!client) throw new Error(`Page not found: ${id}`);
    this.#currentPageId = id;
    client.send('Page.bringToFront').catch(() => {});
    return client;
  }

  async create(url = 'about:blank') {
    if (!this.#browserClient) throw new Error('Not connected to browser');

    const { targetId } = await this.#browserClient.send('Target.createTarget', { url });
    const client = await this.#waitAndAttachPage(targetId, 10000);
    const info = this.#pageInfos.get(targetId);

    this.#currentPageId = targetId;
    return { client, pageInfo: info };
  }

  async close(id) {
    if (!this.#browserClient) throw new Error('Not connected to browser');

    const pageClient = this.#pages.get(id);
    if (pageClient) {
      try { pageClient.close(); } catch {}
    }

    await this.#browserClient.send('Target.closeTarget', { targetId: id });

    this.#pages.delete(id);
    this.#pageInfos.delete(id);

    if (this.#currentPageId === id) {
      const pages = this.list().filter(p => p.type === 'page' && !p.url?.startsWith('chrome-extension://'));
      this.#currentPageId = pages[0]?.id || null;
    }
  }

  async navigate(url, timeout = 30000) {
    if (!this.#currentPageId) {
      const result = await this.create(url);
      const client = result.client;
      await this.#waitForLoad(client, timeout);
      const info = this.currentInfo();
      return { title: info?.title || '', url: info?.url || url };
    }

    const client = this.current();
    await client.send('Page.navigate', { url });

    try {
      await this.#waitForLoad(client, timeout);
    } catch {}

    const info = this.currentInfo();
    return { title: info?.title || '', url: info?.url || url };
  }

  async getPageInfo() {
    const client = this.current();
    const { result } = await client.send('Runtime.evaluate', {
      expression: 'JSON.stringify({ title: document.title, url: location.href })',
      returnByValue: true,
    });
    return JSON.parse(result?.value || '{}');
  }

  async closeAll() {
    for (const [, client] of this.#pages) {
      try { client.close(); } catch {}
    }
    if (this.#browserClient) {
      try { this.#browserClient.close(); } catch {}
    }
    this.#pages.clear();
    this.#pageInfos.clear();
    this.#browserClient = null;
    this.#currentPageId = null;
  }

  async #refreshAndAttachPages() {
    let entries;
    try {
      const response = await fetch(`http://127.0.0.1:${this.#port}/json`, {
        signal: AbortSignal.timeout(5000),
      });
      entries = await response.json();
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.type !== 'page') continue;

      this.#pageInfos.set(entry.id, {
        id: entry.id,
        title: entry.title || '',
        url: entry.url || '',
        type: entry.type,
      });

      if (!this.#pages.has(entry.id) && entry.webSocketDebuggerUrl) {
        try {
          const pageClient = new CdpClient();
          await pageClient.connect(entry.webSocketDebuggerUrl);
          this.#pages.set(entry.id, pageClient);
        } catch {}
      }
    }

    if (!this.#currentPageId) {
      const firstPage = entries.find(e => e.type === 'page' && !e.url?.startsWith('chrome-extension://'));
      if (firstPage && this.#pages.has(firstPage.id)) {
        this.#currentPageId = firstPage.id;
      }
    }

    try {
      await this.#browserClient.send('Target.setDiscoverTargets', { discover: true });
    } catch {}
  }

  async #waitAndAttachPage(targetId, timeout) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
      try {
        const response = await fetch(`http://127.0.0.1:${this.#port}/json`, {
          signal: AbortSignal.timeout(3000),
        });
        const entries = await response.json();
        const entry = entries.find(e => e.id === targetId);

        if (entry && entry.webSocketDebuggerUrl) {
          this.#pageInfos.set(entry.id, {
            id: entry.id, title: entry.title || '', url: entry.url || '', type: entry.type,
          });

          const pageClient = new CdpClient();
          await pageClient.connect(entry.webSocketDebuggerUrl);
          this.#pages.set(targetId, pageClient);
          return pageClient;
        }
      } catch {}

      await new Promise(r => setTimeout(r, 300));
    }

    throw new Error(`Page creation timeout: ${targetId}`);
  }

  async #onTargetAttached({ targetInfo }) {
    if (targetInfo.type !== 'page') return;

    this.#pageInfos.set(targetInfo.targetId, {
      id: targetInfo.targetId,
      title: targetInfo.title || '',
      url: targetInfo.url || '',
      type: targetInfo.type,
    });

    if (!this.#pages.has(targetInfo.targetId)) {
      try {
        const response = await fetch(`http://127.0.0.1:${this.#port}/json`, {
          signal: AbortSignal.timeout(3000),
        });
        const entries = await response.json();
        const entry = entries.find(e => e.id === targetInfo.targetId);

        if (entry?.webSocketDebuggerUrl) {
          const pageClient = new CdpClient();
          await pageClient.connect(entry.webSocketDebuggerUrl);
          this.#pages.set(targetInfo.targetId, pageClient);
        }
      } catch {}
    }

    if (!this.#currentPageId && !targetInfo.url?.startsWith('chrome-extension://')) {
      this.#currentPageId = targetInfo.targetId;
    }
  }

  #onTargetDetached({ targetId }) {
    const client = this.#pages.get(targetId);
    if (client) {
      try { client.close(); } catch {}
    }
    this.#pages.delete(targetId);
    this.#pageInfos.delete(targetId);

    if (this.#currentPageId === targetId) {
      const pages = this.list().filter(p => p.type === 'page' && !p.url?.startsWith('chrome-extension://'));
      this.#currentPageId = pages[0]?.id || null;
    }
  }

  #onTargetInfoChanged({ targetInfo }) {
    this.#pageInfos.set(targetInfo.targetId, {
      id: targetInfo.targetId,
      title: targetInfo.title || '',
      url: targetInfo.url || '',
      type: targetInfo.type,
    });
  }

  #waitForLoad(client, timeout = 30000) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const settle = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        client.off('Page.loadEventFired', onLoadEvent);
        client.off('Page.lifecycleEvent', onLifecycle);
        resolve();
      };

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        client.off('Page.loadEventFired', onLoadEvent);
        client.off('Page.lifecycleEvent', onLifecycle);
        reject(new Error(`Page load timeout (${timeout}ms)`));
      }, timeout);

      const onLoadEvent = () => settle();
      client.on('Page.loadEventFired', onLoadEvent);

      const onLifecycle = (params) => {
        if (params.name === 'networkIdle' || params.name === 'networkAlmostIdle') {
          settle();
        }
      };
      client.on('Page.lifecycleEvent', onLifecycle);

      client.send('Page.setLifecycleEventsEnabled', { enabled: true }).catch(() => {});

      // Use setTimeout recursion (self-canceling when settled) instead of setInterval
      const poll = () => {
        if (settled) return;
        client.send('Runtime.evaluate', {
          expression: 'document.readyState',
          returnByValue: true,
        }).then(({ result }) => {
          if (!settled && result?.value === 'complete') settle();
          if (!settled) setTimeout(poll, 500);
        }).catch(() => {
          if (!settled) setTimeout(poll, 500);
        });
      };
      poll();

      client.send('Runtime.evaluate', {
        expression: 'document.readyState',
        returnByValue: true,
      }).then(({ result }) => {
        if (result?.value === 'complete') settle();
      }).catch(() => {});
    });
  }
}

export const session = new Session();
