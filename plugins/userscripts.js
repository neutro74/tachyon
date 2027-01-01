// Your own JavaScript, per site, run before the site's scripts. Set pluginOptions.userscripts =
// { code, sites } (no sites: every site), or add entries to SCRIPTS: a hostname pattern and a function.
// (In the page, location is Tachyon's proxied address; the site's hostname is passed in as `host`.)
(() => {
  const options = tachyon.options?.userscripts;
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
      if (options?.code && on(options.sites, host)) out += tag(`(function(host){\n${options.code}\n})(${name})`);
      return out;
    },
  });
})();
