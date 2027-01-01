// Tells sites not to sell or share your data: the Sec-GPC and DNT headers, and navigator.globalPrivacyControl.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'privacy-signals',
    request(req) {
      req.headers.set('sec-gpc', '1');
      req.headers.set('dnt', '1');
    },
    inject: () =>
      run(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true })),
  });
})();
