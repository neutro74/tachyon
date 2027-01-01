# Plugins

Each file here is one plugin. Put the ones you want on your site and name them when you start:

```js
Tachyon.start({ relay, key, plugins: ['plugins/strip-tracking.js', 'plugins/dark-mode.js'] });
```

The build copies them to `dist/plugins/`. Some take settings, given when you start:

```js
Tachyon.start({
  relay, key,
  plugins: ['plugins/block-sites.js', 'plugins/userscripts.js'],
  pluginOptions: {
    'block-sites': { sites: ['tiktok.com'] },
    userscripts: { scripts: [{ code: 'console.log(host)', sites: ['example.com'] }, { code: 'console.log(1)' }] },
    // also: 'custom-css': { css, sites }, language: { language: 'fr-FR' }
  },
});
```

| Plugin | What it does |
|---|---|
| `allow-copy` | Gives back right-click, selection, copy and paste where sites switch them off |
| `block-sites` | Blocks the sites you list, with their subdomains |
| `cookie-banners` | Hides the common cookie consent banners |
| `custom-css` | Your CSS, per site |
| `dark-mode` | Darkens light sites and leaves dark ones alone |
| `data-saver` | Skips images, video, audio and web fonts |
| `language` | Asks sites for a language other than your browser's |
| `no-autoplay` | Video and audio wait for a click or key press |
| `no-popups` | No windows without a click, no "leave this page?" prompts |
| `picture-in-picture` | Alt+P pops the largest video out |
| `privacy-signals` | Sends Global Privacy Control and Do Not Track |
| `reader` | Alt+R shows just the article |
| `request-log` | Logs every request in the service worker's console |
| `sponsorblock` | Skips sponsor segments on YouTube, using data from [SponsorBlock](https://sponsor.ajay.app) |
| `strip-tracking` | Removes `utm_*`, `fbclid`, `gclid` and the like from addresses |
| `unstick` | Alt+U removes floating headers and overlays |
| `userscripts` | Your JavaScript, per site, before the site's own |
| `video-speed` | `]` faster, `[` slower, `\` normal |
| `youtube-clean` | Hides Shorts shelves, end-screen cards and overlays |

Several can be loaded at once. A plugin that changes an address or headers passes them on to the
next; one that answers a request itself ends the chain.

`node tools/plugins-test.mjs` checks each against a live page (it needs a relay on `:8791` with
`TACHYON_KEYS=dev`, Chrome, and `playwright-core`).
