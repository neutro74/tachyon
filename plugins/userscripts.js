// Your own JavaScript, per site, run before the site's scripts. Add entries to SCRIPTS.
// (In the page, location is Tachyon's proxied address; the site's hostname is passed to your function.)
(() => {
  const SCRIPTS = [
    // [hostname pattern, function]
    [/(^|\.)example\.com$/, (host) => console.log('userscript running on', host)],
  ];
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'userscripts',
    inject(page) {
      const host = new URL(page.url).hostname;
      return SCRIPTS.filter(([re]) => re.test(host)).map(([, fn]) => run(fn, host)).join('');
    },
  });
})();
