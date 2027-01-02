// The admin panel (Alt+Shift+A, admins only; the server checks every request).

import { el, icon, ICONS, contextMenu, dialog } from './ui.js';
import { ago, avatar, empty, spinner, swap } from './apps/common.js';

const SECTIONS = [
  ['overview', 'Overview'],
  ['people', 'People'],
  ['invites', 'Invites'],
  ['chat', 'Chat'],
  ['reports', 'Reports'],
  ['announce', 'Announce'],
];

const RULES = [
  ['any', 'Any number of devices'],
  ['one', 'One device (newest wins)'],
  ['lock', 'One device (locked)'],
];

let win = null;

export function toggleAdmin(api, toast) {
  if (win) return close();
  let section = 'overview';
  const nav = el('nav', { class: 'admin-nav' });
  const pane = el('section', { class: 'admin-pane' });
  const scrim = el('div', { class: 'admin-scrim', onclick: close });
  win = el('div', { class: 'admin', role: 'dialog', 'aria-label': 'Admin' }, nav, pane);
  document.body.append(scrim, win);
  requestAnimationFrame(() => (scrim.classList.add('on'), win.classList.add('on')));
  const onKey = (e) => e.key === 'Escape' && close();
  addEventListener('keydown', onKey);
  win.closeAdmin = () => (removeEventListener('keydown', onKey), scrim.classList.remove('on'), setTimeout(() => scrim.remove(), 300));

  const header = (title, ...extra) => el('header', { class: 'admin-head' }, el('h2', {}, title), ...extra, el('button', { class: 'icon', title: 'Close', onclick: close }, icon(ICONS.close)));
  const fail = (e) => toast(e.message);
  const fmtBytes = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);
  const fmtTime = (ms) => {
    const h = Math.floor(ms / 3600000);
    return h > 48 ? `${Math.floor(h / 24)} days` : h ? `${h} h ${Math.floor((ms % 3600000) / 60000)} min` : `${Math.floor(ms / 60000)} min`;
  };

  function paintNav() {
    nav.replaceChildren(
      el('div', { class: 'admin-title' }, 'Admin'),
      ...SECTIONS.map(([id, name]) => el('button', { class: id === section ? 'on' : '', onclick: () => go(id) }, name)),
    );
  }
  function go(id) {
    section = id;
    paintNav();
    ({ overview, people, invites, chat, reports, announce })[id]();
  }

  async function overview() {
    swap(pane, header('Overview'), el('div', { class: 'app-loading rel' }, spinner()));
    try {
      const o = await api.get('/api/admin/overview');
      const stat = (n, label) => el('div', { class: 'admin-stat' }, el('div', { class: 'admin-num' }, String(n)), el('div', { class: 'admin-label' }, label));
      const line = (k, v) => el('div', { class: 'admin-line' }, el('span', {}, k), el('span', {}, v));
      swap(
        pane,
        header('Overview'),
        el('div', { class: 'admin-stats' }, stat(o.users, 'Accounts'), stat(o.today, 'Active today'), stat(o.active, 'Active this week'), stat(o.online, 'Online now')),
        el('h3', {}, 'Server'),
        el(
          'div',
          { class: 'admin-lines' },
          line('Up for', fmtTime(o.uptime)),
          line('Memory', fmtBytes(o.memory)),
          line('Disk free', o.disk ? `${fmtBytes(o.disk.free)} of ${fmtBytes(o.disk.total)}` : '?'),
          line('Tachyon AI', o.ai?.available ? o.ai.model : 'Off'),
          line('Chat', `${o.messages} messages in ${o.rooms} rooms`),
          line('Reports waiting', String(o.reports)),
          line('Node', o.node),
        ),
      );
    } catch (e) {
      swap(pane, header('Overview'), empty('Could not load', e.message));
    }
  }

  async function people(query = '') {
    const q = el('input', { class: 'field admin-search', placeholder: 'Search people', value: query, spellcheck: 'false' });
    const list = el('div', { class: 'admin-list' }, el('div', { class: 'app-loading rel' }, spinner()));
    const everyone = el('select', { class: 'field' }, ...RULES.map(([v, name]) => el('option', { value: v }, name)));
    everyone.addEventListener('change', () => api.post('/api/admin/device-rule', { rule: everyone.value }).then(() => (toast('Saved'), load(q.value.trim())), fail));
    swap(pane, header('People'), el('label', { class: 'admin-line' }, el('span', {}, 'Devices for everyone'), everyone), q, list);
    let timer = 0;
    q.addEventListener('input', () => (clearTimeout(timer), (timer = setTimeout(() => load(q.value.trim()), 250))));
    q.focus();
    async function load(text) {
      try {
        const { users, deviceRule } = await api.get(`/api/admin/users?q=${encodeURIComponent(text)}`);
        everyone.value = deviceRule;
        list.replaceChildren(...(users.length ? users.map(row) : [empty('Nobody found', '')]));
      } catch (e) {
        list.replaceChildren(empty('Could not load', e.message));
      }
    }
    function row(u) {
      const set = async (change) => {
        try {
          await api.post(`/api/admin/users/${encodeURIComponent(u.username)}`, change);
          Object.assign(u, change);
          r.replaceWith(row(u));
        } catch (e) {
          fail(e);
        }
      };
      const sw = (on, label, change, disabled) => el('button', { class: `toggle ${on ? 'on' : ''}`, title: label, 'aria-label': label, disabled: disabled ? 'true' : null, onclick: () => set(change) });
      const r = el(
        'div',
        { class: `admin-person ${u.banned ? 'banned' : ''}` },
        avatar({ ...u, avatar: u.avatar }, 34),
        el('div', { class: 'admin-who' }, el('div', {}, el('strong', {}, u.name), u.admin ? el('span', { class: 'badge' }, 'Admin') : '', u.banned ? el('span', { class: 'badge danger' }, 'Banned') : '', u.mutedUntil ? el('span', { class: 'badge danger' }, 'Muted') : '', u.noAi ? el('span', { class: 'badge' }, 'No AI') : '', u.noGames ? el('span', { class: 'badge' }, 'No games') : '', u.deviceRule ? el('span', { class: 'badge' }, RULES.find(([v]) => v === u.deviceRule)[1]) : ''), el('div', { class: 'muted small' }, `@${u.username} · ${u.seen ? `seen ${ago(u.seen)}` : 'never signed in'} · ${u.devices} signed in · ${u.messages} messages`)),
        el('label', { class: 'admin-switch' }, el('span', {}, 'Banned'), sw(u.banned, 'Banned', { banned: !u.banned }, u.admin)),
        el('button', { class: 'icon', title: 'More', onclick: (e) => more(e, u) }, icon('<circle cx="3.5" cy="8" r="1"/><circle cx="8" cy="8" r="1"/><circle cx="12.5" cy="8" r="1"/>')),
      );
      for (const b of r.querySelectorAll('[disabled="true"]')) b.disabled = true;
      return r;
    }
    function more(e, u) {
      const change = (body, done) => api.post(`/api/admin/users/${encodeURIComponent(u.username)}`, body).then(() => (toast(done), load(pane.querySelector('.admin-search').value.trim())), fail);
      const mute = (ms, label) => ({ label, disabled: u.admin, action: () => change({ mutedFor: ms }, ms ? `${u.name} is muted` : `${u.name} can chat again`) });
      contextMenu(e, [
        { label: 'Devices…', action: () => devices(u) },
        ...RULES.map(([v, name]) => ({ label: `${u.deviceRule === v ? '✓ ' : ''}${name}`, disabled: u.admin, action: () => change({ deviceRule: v }, 'Saved') })),
        { label: `${u.deviceRule ? '' : '✓ '}Same as everyone`, disabled: u.admin, action: () => change({ deviceRule: '' }, 'Saved') },
        '-',
        ...(u.mutedUntil ? [mute(0, 'Unmute')] : [mute(3600000, 'Mute for an hour'), mute(86400000, 'Mute for a day'), mute(7 * 86400000, 'Mute for a week')]),
        { label: u.noAi ? 'Allow Tachyon AI' : 'Turn off Tachyon AI', disabled: u.admin, action: () => change({ noAi: !u.noAi }, 'Saved') },
        { label: u.noGames ? 'Allow games' : 'Turn off games', disabled: u.admin, action: () => change({ noGames: !u.noGames }, 'Saved') },
        '-',
        { label: 'Reset password', disabled: u.admin, action: () => resetPassword(u) },
        { label: 'Sign out everywhere', disabled: u.admin, action: () => api.post(`/api/admin/users/${encodeURIComponent(u.username)}/signout`).then(() => toast(`${u.name} was signed out`), fail) },
        '-',
        { label: 'Delete account', disabled: u.admin, action: () => remove(u) },
      ]);
    }
    function devices(u) {
      dialog((done) => {
        const box = el('div', { class: 'admin-list' }, el('div', { class: 'app-loading rel' }, spinner()));
        const url = `/api/admin/users/${encodeURIComponent(u.username)}`;
        const fill = () =>
          api.get(`${url}/devices`).then(({ devices: all }) => {
            box.replaceChildren(...(all.length ? all.map((d) => el('div', { class: 'admin-person' }, el('div', { class: 'admin-who' }, el('div', {}, el('strong', {}, d.agent)), el('div', { class: 'muted small' }, `signed in ${ago(d.created)} · seen ${ago(d.seen)}`)), el('button', { class: 'button', disabled: u.admin ? true : null, onclick: () => api.post(`${url}/signout`, { created: d.created }).then(fill, fail) }, 'Sign out'))) : [empty('Not signed in anywhere', '')]));
          }, fail);
        fill();
        return el('div', { class: 'form' }, el('h3', {}, `${u.name}'s devices`), box, el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: done }, 'Close')));
      });
    }
    function resetPassword(u) {
      dialog((done) => {
        const pass = el('input', { type: 'text', placeholder: 'New password (8 or more characters)', autocomplete: 'off' });
        const form = el('form', { class: 'form' }, el('h3', {}, `New password for ${u.name}`), pass, el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: done }, 'Cancel'), el('button', { class: 'button primary' }, 'Set password')));
        form.onsubmit = (ev) => {
          ev.preventDefault();
          api.post(`/api/admin/users/${encodeURIComponent(u.username)}/password`, { password: pass.value }).then(() => (done(), toast('Password changed. They were signed out.')), fail);
        };
        setTimeout(() => pass.focus(), 60);
        return form;
      });
    }
    function remove(u) {
      dialog((done) => {
        const form = el('form', { class: 'form' }, el('h3', {}, `Delete ${u.name}?`), el('p', { class: 'muted' }, 'Their profile, messages and synced data are removed for good.'), el('div', { class: 'actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'button', onclick: done }, 'Cancel'), el('button', { class: 'button danger' }, 'Delete')));
        form.onsubmit = (ev) => {
          ev.preventDefault();
          api.post(`/api/admin/users/${encodeURIComponent(u.username)}/delete`).then(() => (done(), toast('Account deleted'), load(q.value.trim())), fail);
        };
        return form;
      });
    }
    load(query);
  }

  async function invites() {
    const note = el('input', { class: 'field', placeholder: 'Who it is for (optional)', maxlength: '80' });
    const make = el('form', { class: 'admin-add' }, note, el('button', { class: 'button primary' }, 'Make invite code'));
    const fresh = el('div', { class: 'admin-fresh', hidden: true });
    const list = el('div', { class: 'admin-list' }, el('div', { class: 'app-loading rel' }, spinner()));
    swap(pane, header('Invites'), el('p', { class: 'muted' }, 'Making an account needs an invite code. Each code works once; the server checks it.'), make, fresh, list);
    make.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const { code } = await api.post('/api/admin/invites', { note: note.value.trim() });
        note.value = '';
        fresh.hidden = false;
        fresh.replaceChildren(el('div', { class: 'muted small' }, 'New invite code'), el('div', { class: 'admin-code' }, code), el('button', { class: 'button', onclick: () => navigator.clipboard.writeText(code).then(() => toast('Copied')) }, 'Copy'));
        load();
      } catch (err) {
        fail(err);
      }
    };
    async function load() {
      try {
        const { invites: all } = await api.get('/api/admin/invites');
        list.replaceChildren(
          ...(all.length
            ? all.map((i) =>
                el(
                  'div',
                  { class: `admin-person ${i.used || i.revoked ? 'banned' : ''}` },
                  el('div', { class: 'admin-who' }, el('div', {}, el('strong', { class: 'admin-code small' }, i.code), i.note ? el('span', { class: 'muted small' }, i.note) : ''), el('div', { class: 'muted small' }, i.used ? `used by @${i.used} ${ago(i.usedAt)}` : i.revoked ? 'revoked' : `unused · made ${ago(i.created)}`)),
                  !i.used && !i.revoked ? el('button', { class: 'button', onclick: () => navigator.clipboard.writeText(i.code).then(() => toast('Copied')) }, 'Copy') : '',
                  !i.used && !i.revoked ? el('button', { class: 'button danger', onclick: () => api.post(`/api/admin/invites/${encodeURIComponent(i.code)}/revoke`).then(load, fail) }, 'Revoke') : '',
                ),
              )
            : [empty('No invites yet', '')]),
        );
      } catch (e) {
        list.replaceChildren(empty('Could not load', e.message));
      }
    }
    load();
  }

  async function chat() {
    const list = el('div', { class: 'admin-list' }, el('div', { class: 'app-loading rel' }, spinner()));
    swap(pane, header('Chat', el('button', { class: 'chip', onclick: () => chat() }, icon(ICONS.reload), 'Refresh')), list);
    try {
      const { messages } = await api.get('/api/admin/messages?limit=100');
      list.replaceChildren(
        ...(messages.length
          ? messages.map((m) => {
              const r = el(
                'div',
                { class: 'admin-msg' },
                el('div', { class: 'admin-msg-head' }, el('strong', {}, m.bot || m.username || '?'), el('span', { class: 'muted small' }, `${m.kind === 'dm' ? 'direct message' : `#${m.room}`} · ${ago(m.created)}`)),
                el('div', { class: 'admin-msg-body' }, m.body),
                el('button', { class: 'icon', title: 'Delete message', onclick: () => api.post(`/api/admin/messages/${m.id}/delete`).then(() => r.remove(), fail) }, icon(ICONS.close)),
              );
              return r;
            })
          : [empty('No messages yet', '')]),
      );
    } catch (e) {
      list.replaceChildren(empty('Could not load', e.message));
    }
  }

  async function reports() {
    const list = el('div', { class: 'admin-list' }, el('div', { class: 'app-loading rel' }, spinner()));
    swap(pane, header('Reports', el('button', { class: 'chip', onclick: () => reports() }, icon(ICONS.reload), 'Refresh')), list);
    try {
      const { reports: all } = await api.get('/api/admin/reports');
      list.replaceChildren(
        ...(all.length
          ? all.map((r) => {
              const done = () => api.post(`/api/admin/reports/${r.id}/done`).then(() => box.remove(), fail);
              const who = r.author ? `/api/admin/users/${encodeURIComponent(r.author)}` : null;
              const box = el(
                'div',
                { class: 'admin-msg' },
                el('div', { class: 'admin-msg-head' }, el('strong', {}, r.author || 'Tachyon AI or a deleted account'), el('span', { class: 'muted small' }, `${r.place} · reported by @${r.reporter || '?'} ${ago(r.created)}`)),
                el('div', { class: 'admin-msg-body' }, r.body, r.reason ? el('div', { class: 'muted small' }, `Why: ${r.reason}`) : ''),
                el(
                  'div',
                  { class: 'chips' },
                  el('button', { class: 'chip', onclick: () => api.post(`/api/admin/messages/${r.message}/delete`).catch(() => {}).then(done) }, 'Delete message'),
                  who ? el('button', { class: 'chip', onclick: () => api.post(who, { mutedFor: 86400000 }).then(() => toast('Muted for a day'), fail) }, 'Mute for a day') : '',
                  who ? el('button', { class: 'chip', onclick: () => api.post(who, { banned: true }).then(() => toast('Banned'), fail) }, 'Ban') : '',
                  el('button', { class: 'chip', onclick: done }, 'Dismiss'),
                ),
              );
              return box;
            })
          : [empty('No reports', 'Messages people report in chat show up here.')]),
      );
    } catch (e) {
      list.replaceChildren(empty('Could not load', e.message));
    }
  }

  function announce() {
    const text = el('textarea', { class: 'field', rows: '4', maxlength: '500', placeholder: 'Say something to everyone using Tachyon right now' });
    const send = el('button', { class: 'button primary' }, 'Send to everyone');
    const form = el('form', { class: 'admin-announce' }, text, el('div', {}, send));
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!text.value.trim()) return text.focus();
      send.disabled = true;
      try {
        await api.post('/api/admin/announce', { text: text.value.trim() });
        text.value = '';
        toast('Announced');
      } catch (err) {
        fail(err);
      }
      send.disabled = false;
    };
    swap(pane, header('Announce'), el('p', { class: 'muted' }, 'Shows as a notice for everyone who is signed in and has Tachyon open.'), form);
    text.focus();
  }

  go('overview');
}

function close() {
  if (!win) return;
  const w = win;
  win = null;
  w.closeAdmin();
  w.classList.remove('on');
  setTimeout(() => w.remove(), 300);
}
