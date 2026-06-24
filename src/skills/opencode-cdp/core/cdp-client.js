import { get } from './config.js';
import { logger } from './logger.js';

function getWebSocket() {
  if (typeof WebSocket !== 'undefined') return WebSocket;
  throw new Error(
    'CdpClient requires built-in WebSocket.\n' +
    'Node 18-21: run with --experimental-websocket flag\n' +
    'Node 22+: built-in WebSocket is stable and always available'
  );
}

export class CdpClient {
  #ws = null;
  #pending = new Map();
  #handlers = new Map();
  #queue = [];
  #wsUrl = null;
  #reconnecting = false;
  #id = 0;
  #reconnectAttempts = 0;
  #maxReconnectAttempts = get('reconnect.maxAttempts') ?? 5;
  #reconnectBaseDelay = get('reconnect.baseDelay') ?? 1000;
  #onConnectHooks = [];
  #onDisconnectHooks = [];

  get connected() {
    return this.#ws?.readyState === 1;
  }

  get wsUrl() {
    return this.#wsUrl;
  }

  async connect(wsUrl) {
    this.#wsUrl = wsUrl;
    this.#reconnecting = false;
    this.#reconnectAttempts = 0;
    logger.info('CdpClient', `Connecting to ${wsUrl}`);
    await this.#doConnect();
    logger.info('CdpClient', 'Connected');
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      if (!this.connected) {
        this.#queue.push({ method, params, resolve, reject });
        if (!this.#reconnecting && this.#wsUrl) {
          this.#startReconnect();
        }
        return;
      }

      const id = ++this.#id;
      const payload = { id, method, params };

      this.#pending.set(id, { resolve, reject, method });

      try {
        this.#ws.send(JSON.stringify(payload));
      } catch {
        this.#pending.delete(id);
        this.#queue.push({ method, params, resolve, reject });
        this.#startReconnect();
      }
    });
  }

  on(method, handler) {
    if (!this.#handlers.has(method)) {
      this.#handlers.set(method, new Set());
    }
    this.#handlers.get(method).add(handler);
  }

  off(method, handler) {
    const set = this.#handlers.get(method);
    if (set) {
      set.delete(handler);
      if (set.size === 0) this.#handlers.delete(method);
    }
  }

  onConnect(fn) {
    this.#onConnectHooks.push(fn);
  }

  onDisconnect(fn) {
    this.#onDisconnectHooks.push(fn);
  }

  close() {
    logger.info('CdpClient', 'Closing connection');
    this.#reconnecting = false;
    this.#maxReconnectAttempts = 0;
    this.#wsUrl = null;

    if (this.#ws) {
      try { this.#ws.close(1000, 'Client closing'); } catch {}
      this.#ws = null;
    }

    for (const [, { reject }] of this.#pending) {
      try { reject(new Error('Connection closed')); } catch {}
    }
    this.#pending.clear();

    for (const { reject } of this.#queue) {
      try { reject(new Error('Connection closed')); } catch {}
    }
    this.#queue = [];
  }

  async #doConnect() {
    const WS = getWebSocket();
    return new Promise((resolve, reject) => {
      try {
        const ws = new WS(this.#wsUrl);
        this.#ws = ws;

        const timeout = setTimeout(() => {
          logger.error('CdpClient', `WebSocket connection timeout: ${this.#wsUrl}`);
          reject(new Error(`WebSocket connection timeout: ${this.#wsUrl}`));
        }, 10000);

        ws.onopen = () => {
          clearTimeout(timeout);
          this.#reconnectAttempts = 0;
          this.#reconnecting = false;
          logger.info('CdpClient', 'WebSocket opened');
          for (const fn of this.#onConnectHooks) {
            try { fn(); } catch {}
          }
          this.#flushQueue();
          resolve();
        };

        ws.onmessage = (event) => {
          this.#onMessage(event.data.toString());
        };

        ws.onclose = (event) => {
          clearTimeout(timeout);
          if (this.#reconnecting) return;
          if (!this.#wsUrl) return;
          logger.warn('CdpClient', `WebSocket closed: code=${event.code}, reason=${event.reason}`);
          for (const fn of this.#onDisconnectHooks) {
            try { fn(event.code, event.reason); } catch {}
          }
          if (event.code !== 1000 && event.code !== 1001) {
            this.#startReconnect();
          }
        };

        ws.onerror = () => {};
      } catch (err) {
        logger.error('CdpClient', `Failed to create WebSocket: ${err.message}`);
        reject(new Error(`Failed to create WebSocket: ${err.message}`));
      }
    });
  }

  #onMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.id !== undefined) {
      const pending = this.#pending.get(msg.id);
      if (!pending) return;
      this.#pending.delete(msg.id);

      if (msg.error) {
        pending.reject(new CdpError(
          msg.error.message || 'CDP Error',
          msg.error.code ?? -1,
          pending.method
        ));
      } else {
        pending.resolve(msg.result ?? {});
      }
    } else if (msg.method) {
      const handlers = this.#handlers.get(msg.method);
      if (handlers) {
        for (const fn of handlers) {
          try { fn(msg.params || {}); } catch {}
        }
      }
    }
  }

  #flushQueue() {
    if (this.#queue.length === 0) return;
    const queue = [...this.#queue];
    this.#queue = [];
    for (const { method, params, resolve, reject } of queue) {
      this.send(method, params).then(resolve).catch(reject);
    }
  }

  #startReconnect() {
    if (this.#reconnecting) return;
    if (!this.#wsUrl) return;
    if (this.#reconnectAttempts >= this.#maxReconnectAttempts) {
      logger.error('CdpClient', `Reconnect failed after ${this.#maxReconnectAttempts} attempts`);
      const err = new Error(`CDP reconnect failed after ${this.#maxReconnectAttempts} attempts`);
      for (const [, { reject }] of this.#pending) {
        reject(err);
      }
      this.#pending.clear();
      for (const { reject } of this.#queue) {
        reject(err);
      }
      this.#queue = [];
      return;
    }

    this.#reconnecting = true;
    this.#reconnectAttempts++;

    const delay = this.#reconnectBaseDelay * Math.pow(2, this.#reconnectAttempts - 1);
    const jitter = Math.random() * 500;

    logger.info('CdpClient', `Reconnecting attempt ${this.#reconnectAttempts}/${this.#maxReconnectAttempts} in ${Math.round(delay + jitter)}ms`);

    setTimeout(async () => {
      try {
        await this.#doConnect();
      } catch {
        this.#reconnecting = false;
        if (this.#reconnectAttempts < this.#maxReconnectAttempts) {
          this.#startReconnect();
        } else {
          logger.error('CdpClient', `Reconnect failed after ${this.#maxReconnectAttempts} attempts`);
          const err = new Error(`CDP reconnect failed after ${this.#maxReconnectAttempts} attempts`);
          for (const [, { reject }] of this.#pending) {
            reject(err);
          }
          this.#pending.clear();
          for (const { reject } of this.#queue) {
            reject(err);
          }
          this.#queue = [];
        }
      }
    }, delay + jitter);
  }
}

export class CdpError extends Error {
  constructor(message, code = -1, method = 'unknown') {
    super(message);
    this.name = 'CdpError';
    this.code = code;
    this.method = method;
  }

  toString() {
    return `[CdpError #${this.code}] ${this.method}: ${this.message}`;
  }
}
