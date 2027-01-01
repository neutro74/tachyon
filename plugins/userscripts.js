// Your own JavaScript, per site, run before the site's scripts. Set pluginOptions.userscripts =
// { scripts: [{ code, sites }, …] } (no sites: every site), or add entries to SCRIPTS: a hostname
// pattern and a function. Each runs on its own, so a mistake in one leaves the others working.
// (In the page, location is Tachyon's proxied address; the site's hostname is passed in as `host`.)
(() => {
  const options = tachyon.options?.userscripts;
  const mine = options?.scripts ?? (options?.code ? [options] : []);
  const on = (sites, host) => !sites?.length || sites.some((d) => host === d || host.endsWith('.' + d));
  const SCRIPTS = [
    // [/(^|\.)example\.com$/, (host) => console.log('userscript running on', host)],
  ];
  const tag = (code) => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;
  tachyon.use({
    name: 'userscripts',
    inject(page) {
      const host = new URL(page.url).hostname;
      const name = JSON.stringify(host);
      let out = SCRIPTS.filter(([re]) => re.test(host)).map(([, fn]) => tag(`(${fn})(${name})`)).join('');
      for (const s of mine) if (s.code && on(s.sites, host)) out += tag(`(function(host){\n${s.code}\n})(${name})`);
      return out;
    },
  });
})();
