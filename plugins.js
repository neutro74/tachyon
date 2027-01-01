// The plugins Settings offers (libtachyon's, served from plugins/ beside tachyon.js), and what some
// of them are set up with.

const list = (text) =>
  String(text || '')
    .split(/[\s,]+/)
    .map((s) => s.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, ''))
    .filter(Boolean);
const sites = { key: 'sites', label: 'Only on these sites', placeholder: 'Every site. Or: wikipedia.org, youtube.com', list: true };

export const PLUGINS = [
  ['Pages', [
    ['dark-mode', 'Dark mode', 'Darkens light sites and leaves dark ones alone.'],
    ['reader', 'Reader view', 'Alt+R shows just the article.'],
    ['cookie-banners', 'Hide cookie banners', 'Removes the common consent pop-ups.'],
    ['unstick', 'Remove floating bars', 'Alt+U clears sticky headers and overlays.'],
    ['allow-copy', 'Allow copying', 'Right-click, selection and copy where sites switch them off.'],
    ['no-popups', 'Block pop-ups', 'No windows without a click, no "leave this page?" prompts.'],
  ]],
  ['Video', [
    ['sponsorblock', 'SponsorBlock', 'Skips sponsor segments on YouTube (data from sponsor.ajay.app).'],
    ['youtube-clean', 'Tidy YouTube', 'Hides Shorts shelves, end-screen cards and overlays.'],
    ['no-autoplay', 'Stop autoplay', 'Video and audio wait for a click.'],
    ['video-speed', 'Speed keys', '] faster, [ slower, \\ normal.'],
    ['picture-in-picture', 'Picture in picture', 'Alt+P pops the video out.'],
  ]],
  ['Privacy and data', [
    ['strip-tracking', 'Remove tracking from links', 'Drops utm_, fbclid, gclid and the like.'],
    ['privacy-signals', 'Ask sites not to track', 'Sends Global Privacy Control and Do Not Track.'],
    ['data-saver', 'Data saver', 'Skips images, video, audio and web fonts.'],
    ['language', 'Site language', 'Asks sites for another language.', [{ key: 'language', label: 'Language code', placeholder: 'en-GB, fr-FR, es-ES …' }]],
    ['block-sites', 'Block sites', 'Blocks the sites you list, and their subdomains.', [{ key: 'sites', label: 'Sites to block', placeholder: 'tiktok.com, instagram.com', list: true }]],
  ]],
  ['Your own code', [
    ['custom-css', 'Custom CSS', 'Your styles on the sites you choose.', [{ key: 'css', label: 'CSS', placeholder: 'body { font-size: 18px !important }', area: true }, sites]],
    ['userscripts', 'Userscripts', 'Your JavaScript, run before each page. Only add code you trust.', [{ key: 'scripts', scripts: true }]],
    ['request-log', 'Request log', 'Logs each request in the service worker console, for debugging.'],
  ]],
];

const ALL = PLUGINS.flatMap(([, group]) => group);

export const MAX_SCRIPTS = 10;
/** The saved userscripts: a list (a single script from before there were several becomes the first). */
export function userscripts(settings) {
  const saved = settings.pluginOptions?.userscripts || {};
  if (Array.isArray(saved.scripts)) return saved.scripts;
  return saved.code ? [{ id: 'first', name: '', code: saved.code, sites: saved.sites || '', on: true }] : [];
}

/** The Tachyon.start options for what's switched on. */
export function pluginStart(settings) {
  const on = (settings.plugins || []).filter((id) => ALL.some(([p]) => p === id));
  if (!on.length) return {};
  const pluginOptions = {};
  for (const [id, , , fields] of ALL) {
    if (!fields || !on.includes(id)) continue;
    if (id === 'userscripts') {
      pluginOptions[id] = { scripts: userscripts(settings).filter((s) => s.on !== false && s.code).map((s) => ({ code: s.code, sites: list(s.sites) })) };
      continue;
    }
    const saved = settings.pluginOptions?.[id] || {};
    pluginOptions[id] = Object.fromEntries(fields.map((f) => [f.key, f.list ? list(saved[f.key]) : saved[f.key] || '']));
  }
  return { plugins: on.map((id) => `plugins/${id}.js`), pluginOptions };
}
