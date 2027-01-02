// Chat: text and voice channels anyone can make, and direct messages, live. "@ai" in a message gets an
// answer from Tachyon AI; "@name" (or @everyone / @here) notifies that person (chat-notify.js).
// Voice channels carry audio over the chat connection itself (voice.js: no WebRTC).

import { el, icon, ICONS, contextMenu, dialog } from '../ui.js';
import { avatar, clock, empty, isImage, md, mediaUrl, spinner, swap, signInForm } from './common.js';
import { Voice } from './voice.js';

const I = {
  speaker: '<path d="M3 6v4h2.5L9 13V3L5.5 6z"/><path d="M11.5 5.5a3.5 3.5 0 0 1 0 5"/>',
  mic: '<rect x="6" y="2" width="4" height="8" rx="2"/><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2"/>',
  micOff: '<path d="M10 7V4a2 2 0 0 0-3.9-.6M6 6v1.5A2 2 0 0 0 9.5 9M3.5 7.5a4.5 4.5 0 0 0 7 3.7M12.5 7.5a4.4 4.4 0 0 1-.4 1.9M8 12v2M2.5 2.5l11 11"/>',
  headphones: '<path d="M2.5 11V8.5a5.5 5.5 0 0 1 11 0V11"/><rect x="2.5" y="9.5" width="3" height="4" rx="1"/><rect x="10.5" y="9.5" width="3" height="4" rx="1"/>',
  deaf: '<path d="M2.5 11V8.5A5.5 5.5 0 0 1 11.8 4.6M13.5 8.5V11"/><rect x="2.5" y="9.5" width="3" height="4" rx="1"/><rect x="10.5" y="9.5" width="3" height="4" rx="1"/><path d="M2.5 2.5l11 11"/>',
  hangup: '<path d="M2.5 9.5c3.3-2.7 7.7-2.7 11 0l-1.2 2-2.3-.9V9.2a7 7 0 0 0-4 0v1.4l-2.3.9z"/>',
  bellOff: '<path d="M6 13.5h4M4.2 4.8A4 4 0 0 0 4 6.2V9l-1.5 2h9M8 2a4 4 0 0 1 4 4.2V9M2.5 2.5l11 11"/>',
};

export async function mount(view, ctx, args) {
  const { api, toast } = ctx;
  const notes = ctx.chat; // the shell's chat notifier (unread counts, notifications)
  const root = el('div', { class: 'app chat' });
  view.append(root);
  if (!api.ready || !api.signedIn) {
    root.append(api.ready ? signInForm(api, { title: 'Chat', text: 'Sign in to talk with friends in channels and direct messages.', toast: ctx.toast }) : empty('No app server', 'Add one in Settings → Connection.'));
    const off = api.onChange(() => api.signedIn && (off(), ctx.openApp('chat', args, { here: true })));
    return { destroy: off };
  }
  const me = api.me.username;

  const people = new Map(); // username → profile
  let rooms = [];
  let online = new Set();
  let room = null; // the text channel or DM on screen
  let messages = [];
  const typing = new Map(); // username → timeout
  let replyTo = null;
  let blocked = new Set();

  const channelList = el('div', { class: 'chat-rooms' });
  const dmList = el('div', { class: 'chat-rooms' });
  const onlineList = el('div', { class: 'chat-online' });
  const voiceBar = el('div', { class: 'chat-voicebar', hidden: true });
  const title = el('div', { class: 'chat-title' });
  const list = el('div', { class: 'chat-list' });
  const scroller = el('div', { class: 'chat-scroll' }, list);
  const typingLine = el('div', { class: 'chat-typing' });
  const replyBar = el('div', { class: 'chat-reply', hidden: true });
  const input = el('textarea', { class: 'chat-input', rows: '1', placeholder: 'Message', spellcheck: 'true' });
  root.append(
    el(
      'aside',
      { class: 'chat-side' },
      el('div', { class: 'chat-side-head' }, el('span', {}, 'Channels'), el('button', { class: 'icon', title: 'New channel', onclick: () => channelDialog() }, icon(ICONS.plus))),
      channelList,
      el('div', { class: 'chat-side-head' }, el('span', {}, 'Direct messages'), el('button', { class: 'icon', title: 'New direct message', onclick: newDm }, icon(ICONS.plus))),
      dmList,
      el('div', { class: 'chat-side-head small' }, 'Online'),
      onlineList,
      voiceBar,
    ),
    el('section', { class: 'chat-main' }, title, scroller, el('div', { class: 'chat-composer' }, typingLine, replyBar, el('div', { class: 'chat-box' }, input, el('button', { class: 'ai-send', title: 'Send', onclick: () => send() }, icon(ICONS.arrow))))),
  );

  async function profile(name) {
    if (!name || people.has(name)) return people.get(name);
    people.set(name, { username: name, name });
    try {
      const r = await api.get(`/api/users/${encodeURIComponent(name)}`);
      people.set(name, r.profile);
      paintMessages();
      renderRooms();
      renderOnline();
    } catch {}
    return people.get(name);
  }

  // Profiles

  async function showProfile(name) {
    if (!name) return;
    let p = people.get(name) || { username: name, name };
    try {
      p = (await api.get(`/api/users/${encodeURIComponent(name)}`)).profile;
      people.set(name, p);
    } catch {}
    dialog((close) => {
      const banner = el('div', { class: 'card-banner' });
      banner.style.background = (p.banner || '').split(',')[0] || 'var(--surface-3)';
      if (p.banner?.includes(',') && !isImage(p.banner)) banner.style.background = `linear-gradient(120deg, ${p.banner})`;
      if (isImage(p.banner)) mediaUrl(p.banner).then((src) => src && (banner.style.background = `center / cover no-repeat url("${src}")`));
      const mine = p.username === me;
      return el(
        'div',
        { class: 'profile-card' },
        banner,
        el('div', { class: 'card-face' }, avatar(p, 84)),
        el('div', { class: 'card-name' }, p.name || p.username),
        el('div', { class: 'card-user' }, [`@${p.username}`, p.pronouns].filter(Boolean).join(' · ')),
        p.status ? el('div', { class: 'card-status' }, p.status) : '',
        p.bio ? el('p', { class: 'card-bio' }, p.bio) : '',
        el(
          'div',
          { class: 'actions' },
          el('button', { type: 'button', class: 'button', onclick: close }, 'Close'),
          el('span', { class: 'spacer' }),
          mine
            ? el('button', { class: 'button primary', onclick: () => (close(), ctx.openApp('profile')) }, 'Edit profile')
            : el('button', { class: 'button primary', onclick: () => (close(), dmWith(p.username)) }, 'Message'),
        ),
      );
    });
  }

  // Sidebar

  const mentionsMe = (body) => notes?.mentionsMe?.(body) ?? new RegExp(`@${me}\\b`, 'i').test(body || '');
  const isMuted = (r) => !!notes?.muted?.(r.id);

  function roomButton(r) {
    const badge = r.unread && room?.id !== r.id && (!isMuted(r) || r.mention) ? el('span', { class: `chat-unread ${r.mention ? 'mention' : ''}` }, r.mention && r.kind !== 'dm' ? '@' : String(r.unread)) : '';
    return el(
      'button',
      { class: `chat-room ${room?.id === r.id ? 'on' : ''} ${isMuted(r) ? 'muted' : ''} ${r.unread && room?.id !== r.id ? 'unread' : ''}`, onclick: () => openRoom(r), oncontextmenu: (e) => roomMenu(e, r) },
      r.kind === 'dm' ? avatar(people.get(r.name) || { username: r.name }, 24) : el('span', { class: 'chat-hash' }, '#'),
      el('span', { class: 'chat-room-name' }, r.name),
      isMuted(r) ? el('span', { class: 'chat-muted-icon', title: 'Notifications muted' }, icon(I.bellOff)) : '',
      badge,
    );
  }
  function voiceButton(r) {
    const here = voice.room?.id === r.id;
    const members = (here ? voice.members : r.voice) || [];
    return el(
      'div',
      { class: `chat-voice ${here ? 'on' : ''}` },
      el(
        'button',
        { class: 'chat-room', title: here ? 'You are in this voice channel' : 'Join voice', onclick: () => joinVoice(r), oncontextmenu: (e) => roomMenu(e, r) },
        el('span', { class: 'chat-hash' }, icon(I.speaker)),
        el('span', { class: 'chat-room-name' }, r.name),
        members.length ? el('span', { class: 'chat-count' }, String(members.length)) : '',
      ),
      members.length
        ? el(
            'div',
            { class: 'chat-voice-people' },
            ...members.map((m) =>
              el(
                'button',
                { class: `chat-voice-person ${voice.speaking.has(m.user) ? 'speaking' : ''}`, 'data-voice-user': m.user, onclick: () => showProfile(m.user) },
                avatar(people.get(m.user) || { username: m.user }, 20),
                el('span', {}, people.get(m.user)?.name || m.user),
                m.deaf ? el('span', { class: 'chat-voice-flag', title: 'Deafened' }, icon(I.deaf)) : m.muted ? el('span', { class: 'chat-voice-flag', title: 'Muted' }, icon(I.micOff)) : '',
              ),
            ),
          )
        : '',
    );
  }
  function renderRooms() {
    const text = rooms.filter((r) => r.kind === 'public');
    const voices = rooms.filter((r) => r.kind === 'voice');
    const dms = rooms.filter((r) => r.kind === 'dm');
    channelList.replaceChildren(...text.map(roomButton), ...voices.map(voiceButton));
    dmList.replaceChildren(...(dms.length ? dms.map(roomButton) : [el('div', { class: 'chat-none' }, 'No direct messages yet')]));
    for (const r of dms) profile(r.name);
    for (const r of voices) for (const m of r.voice || []) profile(m.user);
    paintVoiceBar();
  }
  function renderOnline() {
    onlineList.replaceChildren(...[...online].map((n) => el('button', { class: 'chat-person', onclick: () => showProfile(n) }, avatar(people.get(n) || { username: n }, 22), el('span', {}, people.get(n)?.name || n))));
  }
  function paintSpeaking() {
    for (const n of channelList.querySelectorAll('[data-voice-user]')) n.classList.toggle('speaking', voice.speaking.has(n.dataset.voiceUser));
    voiceBar.classList.toggle('speaking', voice.speaking.has(me));
  }
  function paintVoiceBar() {
    voiceBar.hidden = !voice.room;
    if (!voice.room) return voiceBar.replaceChildren();
    voiceBar.replaceChildren(
      el('div', { class: 'chat-voicebar-info' }, el('div', { class: 'chat-voicebar-state' }, 'Voice connected'), el('div', { class: 'chat-voicebar-room' }, voice.room.name)),
      el('button', { class: `icon ${voice.muted ? 'off' : ''}`, title: voice.muted ? 'Unmute' : 'Mute', onclick: () => voice.setMuted(!voice.muted) }, icon(voice.muted ? I.micOff : I.mic)),
      el('button', { class: `icon ${voice.deaf ? 'off' : ''}`, title: voice.deaf ? 'Undeafen' : 'Deafen', onclick: () => voice.setDeaf(!voice.deaf) }, icon(voice.deaf ? I.deaf : I.headphones)),
      el('button', { class: 'icon hangup', title: 'Leave voice', onclick: () => voice.leave() }, icon(I.hangup)),
    );
  }

  async function loadRooms() {
    const r = await api.get('/api/chat/rooms');
    blocked = new Set((await api.get('/api/chat/blocks').catch(() => ({ blocked: [] }))).blocked);
    const had = new Map(rooms.map((x) => [x.id, x]));
    rooms = r.rooms.map((x) => ({ ...x, mention: had.get(x.id)?.mention || (x.kind === 'dm' && x.unread > 0) }));
    online = new Set(r.online);
    for (const n of online) profile(n);
    renderRooms();
    renderOnline();
    // The channel on screen was deleted: go to #general.
    if (room && room.kind !== 'dm' && !rooms.some((x) => x.id === room.id)) openRoom(rooms.find((x) => x.name === 'general') || rooms[0]);
    if (voice.room && !rooms.some((x) => x.id === voice.room.id)) voice.leave();
  }

  function roomMenu(e, r) {
    e.preventDefault();
    contextMenu(e, [
      ...(r.kind !== 'voice' ? [{ label: 'Mark as read', action: () => markRead(r) }] : []),
      ...(notes && r.kind !== 'voice' ? [{ label: isMuted(r) ? 'Unmute notifications' : 'Mute notifications', action: () => (notes.setMuted(r.id, !isMuted(r)), renderRooms()) }] : []),
      ...(r.kind === 'voice' ? [voice.room?.id === r.id ? { label: 'Leave voice', action: () => voice.leave() } : { label: 'Join voice', action: () => joinVoice(r) }] : []),
      ...(r.manage ? ['-', { label: 'Edit channel', action: () => channelDialog(r) }, { label: 'Delete channel', action: () => deleteChannel(r) }] : []),
    ]);
  }
  function markRead(r) {
    r.unread = 0;
    r.mention = false;
    notes?.read(r.id);
    if (r.last) api.post(`/api/chat/rooms/${r.id}/read`, { id: r.last }).catch(() => {});
    renderRooms();
  }

  // Channels

  function channelDialog(r = null) {
    dialog((close) => {
      const name = el('input', { placeholder: 'new-channel', spellcheck: 'false', maxlength: '32' });
      const topic = el('input', { placeholder: 'What it is for (optional)', maxlength: '200' });
      const kind = el('select', {}, el('option', { value: 'text' }, 'Text: messages'), el('option', { value: 'voice' }, 'Voice: talk'));
      if (r) {
        name.value = r.name;
        topic.value = r.topic || '';
      }
      const form = el(
        'form',
        { class: 'form' },
        el('h3', {}, r ? `Edit ${r.kind === 'voice' ? '' : '#'}${r.name}` : 'New channel'),
        r ? '' : el('label', {}, el('span', {}, 'Kind'), kind),
        el('label', {}, el('span', {}, 'Name'), name),
        el('label', {}, el('span', {}, 'Topic'), topic),
        el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: close }, 'Cancel'), el('button', { class: 'button primary' }, r ? 'Save' : 'Make channel')),
      );
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          if (r) await api.post(`/api/chat/channels/${r.id}`, { name: name.value, topic: topic.value });
          else {
            const made = await api.post('/api/chat/channels', { name: name.value, kind: kind.value, topic: topic.value });
            await loadRooms();
            const x = rooms.find((y) => y.id === made.room.id);
            if (x?.kind === 'public') openRoom(x);
          }
          close();
        } catch (err) {
          toast(err.message);
        }
      };
      setTimeout(() => name.focus(), 60);
      return form;
    });
  }
  function deleteChannel(r) {
    dialog((close) =>
      el(
        'div',
        { class: 'form' },
        el('h3', {}, `Delete ${r.kind === 'voice' ? '' : '#'}${r.name}?`),
        el('p', { class: 'muted' }, r.kind === 'voice' ? 'Anyone in it is disconnected.' : 'Its messages go with it, for everyone.'),
        el(
          'div',
          { class: 'actions' },
          el('span', { class: 'spacer' }),
          el('button', { type: 'button', class: 'button', onclick: close }, 'Cancel'),
          el('button', { class: 'button danger', onclick: () => api.post(`/api/chat/channels/${r.id}/delete`).then(close, (err) => toast(err.message)) }, 'Delete'),
        ),
      ),
    );
  }

  // Messages

  async function openRoom(r) {
    if (!r) return;
    if (r.kind === 'voice') return joinVoice(r);
    room = r;
    r.unread = 0;
    r.mention = false;
    notes?.read(r.id);
    replyTo = null;
    paintReply();
    renderRooms();
    ctx.setTitle(r.kind === 'dm' ? r.name : `#${r.name}`);
    ctx.setPath(`${r.id}`);
    title.replaceChildren(
      r.kind === 'dm' ? el('button', { class: 'chat-face', title: r.name, onclick: () => showProfile(r.name) }, avatar(people.get(r.name) || { username: r.name }, 28)) : el('span', { class: 'chat-hash big' }, '#'),
      el('div', { class: 'chat-title-text' }, el('div', { class: 'chat-room-title' }, r.name), r.topic ? el('div', { class: 'muted small' }, r.topic) : ''),
      r.manage ? el('button', { class: 'icon', title: 'Edit channel', onclick: () => channelDialog(r) }, icon(ICONS.edit)) : '',
    );
    input.placeholder = r.kind === 'dm' ? `Message ${r.name}` : `Message #${r.name}`;
    swap(list, el('div', { class: 'chat-wait' }, spinner()));
    try {
      const h = await api.get(`/api/chat/rooms/${r.id}/messages`);
      if (room !== r) return;
      for (const [n, p] of Object.entries(h.users || {})) if (p) people.set(n, p);
      messages = h.messages;
      paintMessages(true);
    } catch (e) {
      swap(list, empty('Could not load messages', e.message));
    }
    input.focus();
  }

  function paintMessages(scroll = false) {
    if (!room) return;
    const stick = scroll || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    if (!messages.length) {
      list.replaceChildren(empty(room.kind === 'dm' ? `This is the start of your conversation with ${room.name}` : `Welcome to #${room.name}`, 'Say hi. Mention @ai to ask Tachyon AI, or @name to get someone’s attention.'));
      return;
    }
    const kids = [];
    let prev = null;
    for (const m of messages) {
      const who = m.bot || m.user;
      const grouped = prev && (prev.bot || prev.user) === who && m.created - prev.created < 5 * 60000 && !m.reply;
      kids.push(message(m, grouped));
      prev = m;
    }
    const known = new Set([...list.querySelectorAll('[data-id]')].map((n) => n.dataset.id));
    list.replaceChildren(...kids);
    for (const k of kids) if (!known.has(k.dataset.id) && !scroll) k.classList.add('fresh');
    if (stick) scroller.scrollTop = scroller.scrollHeight;
  }

  /** Message text with @mentions picked out (yours stronger). */
  function body(text) {
    const out = [];
    let last = 0;
    for (const m of text.matchAll(/(^|[^\w@])@([A-Za-z0-9_.-]{1,32})/g)) {
      const at = m.index + m[1].length;
      out.push(text.slice(last, at));
      const name = m[2];
      const mine = name.toLowerCase() === me.toLowerCase() || /^(everyone|here)$/i.test(name);
      out.push(el('span', { class: `chat-mention ${mine ? 'me' : ''}`, onclick: () => !/^(everyone|here|ai)$/i.test(name) && showProfile(name) }, `@${name}`));
      last = at + name.length + 1;
    }
    out.push(text.slice(last));
    return el('div', { class: 'chat-body' }, ...out);
  }

  function message(m, grouped) {
    const mine = m.user === me;
    if (m.user && blocked.has(m.user)) return el('div', { class: 'chat-msg grouped', 'data-id': String(m.id), oncontextmenu: (e) => menu(e, m, false) }, el('span', { class: 'chat-time-side' }, clock(m.created)), el('div', { class: 'chat-content muted small' }, `Message from ${m.user}, who you blocked`));
    const p = m.bot ? { name: m.bot, username: 'ai' } : people.get(m.user) || { username: m.user, name: m.user || 'Deleted user' };
    const open = m.bot || !m.user ? null : () => showProfile(m.user);
    const replied = m.reply ? messages.find((x) => x.id === m.reply) : null;
    const pinged = !mine && !m.bot && mentionsMe(m.body);
    return el(
      'div',
      { class: `chat-msg ${grouped ? 'grouped' : ''} ${m.bot ? 'bot' : ''} ${pinged ? 'mentioned' : ''}`, 'data-id': String(m.id), oncontextmenu: (e) => menu(e, m, mine) },
      grouped ? el('span', { class: 'chat-time-side' }, clock(m.created)) : m.bot ? el('span', { class: 'avatar ai-avatar', style: '--s:36px' }, icon(ICONS.sparkle)) : el('button', { class: 'chat-face', title: p.name || p.username || '', onclick: open }, avatar(p, 36)),
      el(
        'div',
        { class: 'chat-content' },
        replied ? el('div', { class: 'chat-replied' }, `↪ ${replied.bot || replied.user || 'Deleted user'}: ${replied.body.slice(0, 80)}`) : '',
        grouped ? '' : el('div', { class: 'chat-head' }, el('span', { class: `chat-name ${open ? 'link' : ''}`, onclick: open, style: p.accent ? `color:color-mix(in oklab, ${p.accent} 60%, var(--ink))` : '' }, p.name || p.username), m.bot ? el('span', { class: 'badge' }, 'AI') : '', el('span', { class: 'chat-time' }, clock(m.created))),
        m.bot ? md(m.body, (u) => ctx.open(u)) : body(m.body),
        m.edited ? el('span', { class: 'chat-edited' }, '(edited)') : '',
      ),
      el('div', { class: 'chat-actions' }, el('button', { title: 'Reply', onclick: () => reply(m) }, '↪'), mine ? el('button', { title: 'Edit', onclick: () => edit(m) }, icon(ICONS.edit)) : ''),
    );
  }

  function menu(e, m, mine) {
    e.preventDefault();
    contextMenu(e, [
      { label: 'Reply', action: () => reply(m) },
      { label: 'Copy text', action: () => navigator.clipboard.writeText(m.body).then(() => toast('Copied')) },
      ...(m.user ? [{ label: 'View profile', action: () => showProfile(m.user) }] : []),
      ...(m.user && !mine ? [{ label: `Message ${m.user}`, action: () => dmWith(m.user) }, { label: `Mention ${m.user}`, action: () => mention(m.user) }] : []),
      ...(m.user && !mine ? ['-', { label: 'Report…', action: () => report(m) }, { label: blocked.has(m.user) ? `Unblock ${m.user}` : `Block ${m.user}`, action: () => block(m.user, !blocked.has(m.user)) }] : []),
      ...(mine ? ['-', { label: 'Edit', action: () => edit(m) }, { label: 'Delete', action: () => api.post(`/api/chat/messages/${m.id}/delete`).catch((err) => toast(err.message)) }] : []),
    ]);
  }
  function report(m) {
    dialog((done) => {
      const why = el('input', { type: 'text', placeholder: 'What is wrong with it? (optional)', maxlength: '300' });
      const form = el('form', { class: 'form' }, el('h3', {}, 'Report this message'), el('p', { class: 'muted' }, 'An admin sees the message and your name.'), why, el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: done }, 'Cancel'), el('button', { class: 'button primary' }, 'Report')));
      form.onsubmit = (e) => {
        e.preventDefault();
        api.post(`/api/chat/messages/${m.id}/report`, { reason: why.value }).then(() => (done(), toast('Reported')), (err) => toast(err.message));
      };
      return form;
    });
  }
  // People this account has blocked: their messages are hidden here, and they can't message it.
  function block(name, on) {
    api.post('/api/chat/blocks', { name, on }).then((r) => {
      blocked = new Set(r.blocked);
      toast(on ? `${name} is blocked` : `${name} is unblocked`);
      if (room) openRoom(room);
    }, (err) => toast(err.message));
  }
  function mention(name) {
    input.value = `${input.value.replace(/\s*$/, '')}${input.value.trim() ? ' ' : ''}@${name} `;
    input.focus();
    autosize();
  }
  function reply(m) {
    replyTo = m;
    paintReply();
    input.focus();
  }
  function paintReply() {
    replyBar.hidden = !replyTo;
    if (replyTo) replyBar.replaceChildren(el('span', {}, `Replying to ${replyTo.bot || replyTo.user || 'Deleted user'}`), el('button', { onclick: () => ((replyTo = null), paintReply()) }, icon(ICONS.close)));
  }
  function edit(m) {
    dialog((close) => {
      const t = el('textarea', { class: 'field', rows: '4' });
      t.value = m.body;
      const form = el('form', { class: 'form' }, el('h3', {}, 'Edit message'), t, el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: close }, 'Cancel'), el('button', { class: 'button primary' }, 'Save')));
      form.onsubmit = (e) => {
        e.preventDefault();
        api.post(`/api/chat/messages/${m.id}/edit`, { body: t.value }).then(close, (err) => toast(err.message));
      };
      setTimeout(() => t.focus(), 60);
      return form;
    });
  }

  async function send() {
    const text = input.value.trim();
    if (!text || !room) return;
    input.value = '';
    autosize();
    const replyId = replyTo?.id;
    replyTo = null;
    paintReply();
    if (live.send({ t: 'send', room: room.id, body: text, reply: replyId })) return;
    try {
      await api.post(`/api/chat/rooms/${room.id}/messages`, { body: text, reply: replyId });
    } catch (e) {
      toast(e.message);
      input.value = text;
    }
  }

  async function dmWith(name) {
    try {
      const r = await api.post(`/api/chat/dm/${encodeURIComponent(name)}`);
      await loadRooms();
      openRoom(rooms.find((x) => x.id === r.room.id) || { ...r.room });
    } catch (e) {
      toast(e.message);
    }
  }
  function newDm() {
    dialog((close) => {
      const name = el('input', { placeholder: 'Username', spellcheck: 'false' });
      const form = el('form', { class: 'form' }, el('h3', {}, 'New message'), el('label', {}, el('span', {}, 'To'), name), el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: close }, 'Cancel'), el('button', { class: 'button primary' }, 'Start')));
      form.onsubmit = (e) => {
        e.preventDefault();
        close();
        dmWith(name.value.trim().replace(/^@/, ''));
      };
      setTimeout(() => name.focus(), 60);
      return form;
    });
  }

  function paintTyping() {
    const names = [...typing.keys()].filter((n) => n !== me);
    typingLine.textContent = names.length ? `${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} typing…` : '';
    typingLine.classList.toggle('on', !!names.length);
  }

  // Voice

  async function joinVoice(r) {
    if (voice.room?.id === r.id) return;
    try {
      await voice.join(r);
    } catch (e) {
      toast(e.message);
    }
  }

  // Live events

  const onEvent = (e) => {
    voice.handleEvent(e);
    if (e.t === 'hello') {
      online = new Set(e.online);
      renderOnline();
    } else if (e.t === 'msg') {
      const m = e.message;
      if (room && m.room === room.id) {
        if (!messages.some((x) => x.id === m.id)) messages.push(m);
        typing.delete(m.bot || m.user);
        paintTyping();
        if (m.user) profile(m.user);
        paintMessages();
        if (ctx.active && document.visibilityState === 'visible') api.post(`/api/chat/rooms/${room.id}/read`, { id: m.id }).catch(() => {});
      } else {
        const r = rooms.find((x) => x.id === m.room);
        if (r) {
          if (m.user !== me) {
            r.unread = (r.unread || 0) + 1;
            r.mention ||= r.kind === 'dm' || mentionsMe(m.body);
          }
          r.last = m.id;
          renderRooms();
        } else loadRooms();
      }
    } else if (e.t === 'edit' || e.t === 'delete') {
      const i = messages.findIndex((x) => x.id === (e.message?.id ?? e.id));
      if (i >= 0) {
        if (e.t === 'edit') messages[i] = e.message;
        else messages.splice(i, 1);
        paintMessages();
      }
    } else if (e.t === 'typing' && room && e.room === room.id) {
      clearTimeout(typing.get(e.user));
      typing.set(e.user, setTimeout(() => (typing.delete(e.user), paintTyping()), 4000));
      paintTyping();
    } else if (e.t === 'presence') {
      if (e.online) online.add(e.user);
      else online.delete(e.user);
      profile(e.user);
      renderOnline();
    } else if (e.t === 'rooms') loadRooms();
    else if (e.t === 'voice') {
      const r = rooms.find((x) => x.id === e.room);
      if (r) r.voice = e.members;
      for (const m of e.members) profile(m.user);
      renderRooms();
    } else if (e.t === 'profile') {
      people.set(e.profile.username, e.profile);
      paintMessages();
      renderOnline();
    }
  };
  const live = api.live(onEvent, { onBinary: (b) => voice.handleBinary(b) });
  const voice = new Voice({ live, self: me, toast, onChange: renderRooms, onSpeaking: paintSpeaking });
  notes?.setViewing(() => (room && ctx.active && document.visibilityState === 'visible' ? room.id : null));

  let lastTyping = 0;
  const autosize = () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
  };
  input.addEventListener('input', () => {
    autosize();
    if (room && Date.now() - lastTyping > 2500) {
      lastTyping = Date.now();
      if (!live.send({ t: 'typing', room: room.id })) api.post(`/api/chat/rooms/${room.id}/typing`).catch(() => {});
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  // Coming back to a room that got messages while Tachyon was in the background: mark them read.
  const onVisible = () => document.visibilityState === 'visible' && ctx.active && room && markRead(room);
  document.addEventListener('visibilitychange', onVisible);

  try {
    await loadRooms();
    const want = Number(args.path?.[0]) || null;
    openRoom(rooms.find((r) => r.id === want && r.kind !== 'voice') || rooms.find((r) => r.name === 'general') || rooms.find((r) => r.kind === 'public'));
  } catch (e) {
    list.replaceChildren(empty('Could not load chat', e.message));
  }
  return {
    destroy: () => {
      voice.leave();
      notes?.setViewing(null);
      document.removeEventListener('visibilitychange', onVisible);
      live.close();
    },
    navigate: (a) => {
      const r = rooms.find((x) => x.id === Number(a.path?.[0]));
      if (r) openRoom(r);
    },
  };
}
