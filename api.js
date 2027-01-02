// The app server (server/): accounts, profiles, synced data, chat, AI, YouTube and Music.

/** A random name for this browser, so signing in again here is not counted as a second device. */
function deviceId() {
  let id = localStorage.getItem('tachyon:device');
  if (!id) localStorage.setItem('tachyon:device', (id = crypto.randomUUID()));
  return id;
}

export class Api {
  constructor(base) {
    this.base = (base || '').replace(/\/$/, '');
    this.token = localStorage.getItem('tachyon:token') || '';
    this.me = JSON.parse(localStorage.getItem('tachyon:me') || 'null');
    this.listeners = new Set();
    // Where ordinary requests to the server are blocked, everything goes over one WebSocket instead.
    this.mode = localStorage.getItem('tachyon:api-mode') === 'socket' ? 'socket' : 'http';
    // Fallen back before (another network, or a passing failure): see whether ordinary requests work now.
    this.probe = this.mode === 'socket' ? this.reachable().then((ok) => ok && this.setMode('http')) : null;
    // A request cut off because the page is going away says nothing about the network.
    this.leaving = false;
    addEventListener('beforeunload', () => ((this.leaving = true), setTimeout(() => (this.leaving = false), 5000)));
    addEventListener('pagehide', () => (this.leaving = true));
    addEventListener('pageshow', () => (this.leaving = false));
    this.calls = new Map();
    this.seq = 0;
  }

  /** fetch() to the app server. Some networks (school filters) send ordinary requests to a block page
   * but can't touch WebSockets; there the same requests travel over one socket (server/wsapi.mjs),
   * answered by the same handlers. */
  async fetch(path, init = {}) {
    await this.probe;
    if (this.mode !== 'socket') {
      try {
        return await fetch(this.base + path, init);
      } catch (e) {
        if (e.name === 'AbortError' || this.leaving) throw e;
        // One failure is not a blocked network: switch only if the server can't be reached at all.
        await new Promise((r) => setTimeout(r, 400));
        if (this.leaving || (await this.reachable())) throw e;
        this.setMode('socket');
      }
    }
    return this.socketFetch(path, init);
  }
  /** Whether an ordinary (CORS) request gets to the server. */
  async reachable() {
    try {
      await fetch(`${this.base}/api/health`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
      return true;
    } catch {
      return false;
    }
  }
  setMode(mode) {
    this.mode = mode;
    if (mode === 'socket') localStorage.setItem('tachyon:api-mode', 'socket');
    else localStorage.removeItem('tachyon:api-mode');
  }
  socket() {
    if (this.ws && this.ws.readyState <= 1) return this.wsOpen;
    const ws = (this.ws = new WebSocket(`${this.base.replace(/^http/, 'ws')}/api/ws`));
    this.wsOpen = new Promise((resolve, reject) => {
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new TypeError('Could not reach the app server'));
    });
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      const c = this.calls.get(m.i);
      if (!c) return;
      if (m.s) c.head(m);
      if (m.d) {
        const bin = atob(m.d);
        const bytes = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
        try {
          c.ctrl.enqueue(bytes);
        } catch {}
      }
      if (m.e) {
        this.calls.delete(m.i);
        try {
          c.ctrl.close();
        } catch {}
      }
    };
    ws.onclose = () => {
      for (const c of this.calls.values()) c.fail(new TypeError('The connection to the app server dropped'));
      this.calls.clear();
    };
    return this.wsOpen;
  }
  async socketFetch(path, { method = 'GET', headers = {}, body, signal } = {}) {
    await this.socket();
    const i = ++this.seq;
    let b;
    if (body != null) {
      const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(await new Response(body).arrayBuffer());
      let bin = '';
      for (let k = 0; k < bytes.length; k += 0x8000) bin += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
      b = btoa(bin);
    }
    const call = {};
    const stream = new ReadableStream({
      start: (ctrl) => (call.ctrl = ctrl),
      cancel: () => (this.calls.delete(i), this.ws?.send(JSON.stringify({ i, x: 1 }))),
    });
    const head = new Promise((resolve, reject) => {
      call.head = resolve;
      call.fail = (e) => (reject(e), call.ctrl.error(e));
    });
    this.calls.set(i, call);
    signal?.addEventListener('abort', () => {
      this.calls.delete(i);
      this.ws?.send(JSON.stringify({ i, x: 1 }));
      call.fail(new DOMException('Aborted', 'AbortError'));
    });
    this.ws.send(JSON.stringify({ i, m: method, p: path, h: headers, b }));
    const h = await head;
    return new Response(stream, { status: h.s, headers: h.h });
  }

  get ready() {
    return !!this.base;
  }
  get signedIn() {
    return !!(this.token && this.me);
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  setSession(token, me) {
    this.token = token || '';
    this.me = me || null;
    if (token) localStorage.setItem('tachyon:token', token);
    else localStorage.removeItem('tachyon:token');
    if (me) localStorage.setItem('tachyon:me', JSON.stringify(me));
    else localStorage.removeItem('tachyon:me');
    for (const fn of this.listeners) fn(this.me);
  }

  async req(path, { method = 'GET', body, signal } = {}) {
    if (!this.base) throw new Error('Add an app server in Settings → Connection');
    const headers = {};
    if (this.token) headers.authorization = `Bearer ${this.token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    let r;
    try {
      r = await this.fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('Could not reach the app server');
    }
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && this.token && !path.startsWith('/api/auth/')) this.setSession('', null);
    if (!r.ok) throw Object.assign(new Error(data.error || `Request failed (${r.status})`), { status: r.status });
    return data;
  }
  get = (path, opts) => this.req(path, opts);
  post = (path, body, opts) => this.req(path, { ...opts, method: 'POST', body: body ?? {} });
  put = (path, body, opts) => this.req(path, { ...opts, method: 'PUT', body });

  // Accounts

  /** How this server takes new accounts ('invite' | 'open') and whether it still needs its first
   * admin (setup). Older servers don't say: invite-only, set up. */
  async serverInfo() {
    this._info ??= this.get('/api/server').catch(() => ({ signup: 'invite', setup: false }));
    return this._info;
  }
  /** First run: make the admin account with the code the server printed. */
  async setup(code, username, password) {
    const r = await this.post('/api/setup', { code, username, password, device: deviceId() });
    this._info = Promise.resolve({ ...(await this.serverInfo()), setup: false });
    this.setSession(r.token, r.profile);
    return r.profile;
  }

  async signup(username, password, invite) {
    const r = await this.post('/api/auth/signup', { username, password, invite, device: deviceId() });
    this.setSession(r.token, r.profile);
    return r.profile;
  }
  async login(username, password) {
    const r = await this.post('/api/auth/login', { username, password, device: deviceId() });
    this.setSession(r.token, r.profile);
    return r.profile;
  }
  async logout() {
    await this.post('/api/auth/logout').catch(() => {});
    this.setSession('', null);
  }
  async refresh() {
    if (!this.token || !this.base) return null;
    try {
      const r = await this.get('/api/me');
      this.setSession(this.token, r.profile);
      return r.profile;
    } catch {
      return this.me;
    }
  }
  async saveProfile(changes) {
    const r = await this.put('/api/me/profile', changes);
    this.setSession(this.token, r.profile);
    return r.profile;
  }

  /** Per-account data (settings, shortcuts, playlists, notes, ai, games); local-only when signed out. */
  async load(key) {
    if (this.signedIn) {
      try {
        const r = await this.get(`/api/me/data/${key}`);
        if (r.value != null) localStorage.setItem(`tachyon:data:${key}`, JSON.stringify(r.value));
        return r.value;
      } catch {}
    }
    return JSON.parse(localStorage.getItem(`tachyon:data:${key}`) || 'null');
  }
  save(key, value) {
    localStorage.setItem(`tachyon:data:${key}`, JSON.stringify(value));
    if (!this.signedIn) return Promise.resolve();
    clearTimeout((this.saveTimers ??= {})[key]);
    return new Promise((resolve) => {
      this.saveTimers[key] = setTimeout(() => this.put(`/api/me/data/${key}`, { value }).catch(() => {}).then(resolve), 600);
    });
  }

  // AI

  async aiStatus() {
    try {
      return await this.get('/api/ai/status');
    } catch {
      return { available: false };
    }
  }
  /** Streams an answer: calls onText with the whole text so far. Resolves with the final text. */
  async stream(task, messages, { context, onText, signal } = {}) {
    if (!this.signedIn) throw new Error('Sign in to use Tachyon AI');
    const r = await this.fetch('/api/ai/stream', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ task, messages, context }),
      signal,
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `AI failed (${r.status})`);
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 2);
        if (!line.startsWith('data:')) continue;
        const ev = JSON.parse(line.slice(5));
        if (ev.error) throw new Error(ev.error);
        if (ev.t) {
          text += ev.t;
          onText?.(text);
        }
      }
    }
    return text;
  }
  async complete(task, messages, context) {
    if (!this.signedIn) throw new Error('Sign in to use Tachyon AI');
    return (await this.post('/api/ai/complete', { task, messages, context })).text;
  }

  // Chat: a WebSocket, or HTTPS long-polling where WebSockets are blocked. Same events either way.
  // One connection for the whole page, shared by everyone listening (the shell's chat notifications
  // and the Chat app): it closes when the last listener does.

  /** `onBinary`: binary frames (voice audio), which only come over a WebSocket. */
  live(onEvent, { onBinary } = {}) {
    if (!this._live || this._live.token !== this.token) {
      this._live?.close();
      this._live = this._openLive();
    }
    const L = this._live;
    L.listeners.add(onEvent);
    if (onBinary) L.binary.add(onBinary);
    return {
      send: (msg) => L.send(msg),
      /** A binary frame, if there's a WebSocket (false when long-polling). */
      sendBinary: (buf) => L.sendBinary(buf),
      get mode() {
        return L.mode;
      },
      close: () => {
        L.listeners.delete(onEvent);
        if (onBinary) L.binary.delete(onBinary);
        if (!L.listeners.size) {
          L.close();
          if (this._live === L) this._live = null;
        }
      },
    };
  }

  _openLive() {
    const listeners = new Set();
    const binary = new Set();
    const token = this.token;
    let ws = null;
    let stopped = false;
    let seq = 0;
    let polling = false;
    let poller = null;
    const handle = (e) => {
      if (e.seq) seq = Math.max(seq, e.seq);
      for (const f of [...listeners]) {
        try {
          f(e);
        } catch (err) {
          console.error(err);
        }
      }
    };
    const poll = async () => {
      polling = true;
      while (!stopped) {
        poller = new AbortController();
        try {
          const r = await this.get(`/api/chat/poll?since=${seq}`, { signal: poller.signal });
          if (r.seq) seq = Math.max(seq, r.seq);
          for (const e of r.events) handle(e);
        } catch (e) {
          if (stopped) return;
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    };
    const open = () => {
      const url = `${this.base.replace(/^http/, 'ws')}/api/chat/ws?token=${encodeURIComponent(this.token)}`;
      let opened = false;
      try {
        ws = new WebSocket(url);
      } catch {
        return poll();
      }
      ws.onopen = () => (opened = true);
      ws.binaryType = 'arraybuffer';
      ws.onmessage = (m) => {
        if (typeof m.data !== 'string') {
          for (const f of binary) f(m.data);
          return;
        }
        handle(JSON.parse(m.data));
      };
      ws.onclose = () => {
        if (stopped) return;
        if (!opened) return poll();
        setTimeout(open, 2000);
      };
    };
    open();
    return {
      listeners,
      binary,
      token,
      sendBinary: (buf) => {
        if (ws?.readyState !== 1 || polling) return false;
        // Voice is real time: a backed-up socket drops frames rather than queueing delay.
        if (ws.bufferedAmount > 64 * 1024) return true;
        ws.send(buf);
        return true;
      },
      send: (msg) => {
        if (ws?.readyState === 1 && !polling) return ws.send(JSON.stringify(msg)), true;
        return false;
      },
      get mode() {
        return polling ? 'https' : 'websocket';
      },
      close: () => {
        stopped = true;
        ws?.close();
        poller?.abort();
      },
    };
  }
}
