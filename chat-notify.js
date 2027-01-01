// Chat notifications for the whole shell, whether or not the Chat app is open: unread counts on the
// menu button and the Chat app, and a notice (or a desktop notification when Tachyon is in the
// background) for direct messages and @mentions, or for every message, as set in Settings.
//
//   settings.chatNotify  'mentions' (DMs and @mentions, the default) | 'all' | 'off' (counts only)
//   settings.chatMuted   channel ids: they notify only when someone mentions you

export function chatNotifier({ api, settings, save, notice, openChat }) {
  const rooms = new Map(); // id → { id, kind, name }
  const unread = new Map(); // id → { n, mention }
  let viewing = () => null; // the Chat app says which room it shows (and whether it's on screen)
  let loading = null;

  const me = () => api.me?.username || '';
  const muted = (id) => (settings.chatMuted || []).includes(id);
  const mentionsMe = (body) => {
    const name = me();
    if (!name) return false;
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\w@])@(${esc}|everyone|here)(?![\\w-])`, 'i').test(body || '');
  };

  function paint() {
    let n = 0;
    let mention = false;
    for (const [id, u] of unread) {
      if (muted(id) && !u.mention) continue;
      n += u.n;
      mention ||= u.mention;
    }
    for (const b of document.querySelectorAll('#apps, #apps2, [data-app-badge="chat"]')) {
      b.dataset.badge = n ? (n > 99 ? '99+' : String(n)) : '';
      b.classList.toggle('has-badge', n > 0);
      b.classList.toggle('badge-mention', mention);
    }
  }

  async function load() {
    loading ??= api
      .get('/api/chat/rooms')
      .then((r) => {
        rooms.clear();
        for (const x of r.rooms) {
          rooms.set(x.id, { id: x.id, kind: x.kind, name: x.name });
          // What the server counts as unread; DMs count as wanting you.
          if (x.unread && !unread.has(x.id)) unread.set(x.id, { n: x.unread, mention: x.kind === 'dm' });
          if (!x.unread) unread.delete(x.id);
        }
        paint();
      })
      .catch(() => {})
      .finally(() => (loading = null));
    return loading;
  }

  function show(room, m) {
    const who = m.bot || m.user;
    const title = room.kind === 'dm' ? who : `${who} in #${room.name}`;
    const body = String(m.body || '').replace(/\s+/g, ' ').slice(0, 180);
    const away = document.visibilityState === 'hidden' || !document.hasFocus();
    if (away && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(title, { body, tag: `tachyon-chat-${room.id}` });
        n.onclick = () => {
          window.focus();
          openChat(room.id);
          n.close();
        };
        return;
      } catch {}
    }
    notice(body, null, { title, action: ['Open', () => openChat(room.id)] });
  }

  async function onMessage(m) {
    if (!m || m.user === me()) return;
    if (!rooms.has(m.room)) await load();
    const room = rooms.get(m.room);
    if (!room) return;
    if (viewing() === m.room) return; // on screen in the Chat app: it marks it read
    const mention = room.kind === 'dm' || mentionsMe(m.body);
    const u = unread.get(room.id) || { n: 0, mention: false };
    u.n++;
    u.mention ||= mention;
    unread.set(room.id, u);
    paint();
    const mode = settings.chatNotify || 'mentions';
    if (mode === 'off' || (muted(room.id) && !mention)) return;
    if (mode === 'all' || mention) show(room, m);
  }

  return {
    handle(e) {
      if (e.t === 'msg') onMessage(e.message);
      else if (e.t === 'rooms' || e.t === 'hello') load();
      else if (e.t === 'delete') {
        // A deleted message may have been one of the unread ones; the server's count is the truth.
        if (unread.has(e.room)) load();
      }
    },
    start: load,
    stop() {
      unread.clear();
      rooms.clear();
      paint();
    },
    paint,
    mentionsMe,
    /** The Chat app: which room is on screen (null when none, or Tachyon isn't visible). */
    setViewing(fn) {
      viewing = fn || (() => null);
    },
    read(id) {
      if (unread.delete(id)) paint();
    },
    muted,
    setMuted(id, on) {
      const list = new Set(settings.chatMuted || []);
      if (on) list.add(id);
      else list.delete(id);
      settings.chatMuted = [...list];
      save();
      paint();
    },
  };
}
