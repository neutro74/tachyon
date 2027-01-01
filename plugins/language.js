// Asks sites for another language than your browser's. Set pluginOptions.language.language, or LANGUAGE.
(() => {
  const LANGUAGE = tachyon.options?.language?.language || 'en-GB';
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'language',
    request(req) {
      req.headers.set('accept-language', `${LANGUAGE},${LANGUAGE.split('-')[0]};q=0.9`);
    },
    inject: () =>
      run((lang) => {
        Object.defineProperty(Navigator.prototype, 'language', { get: () => lang, configurable: true });
        Object.defineProperty(Navigator.prototype, 'languages', { get: () => [lang, lang.split('-')[0]], configurable: true });
      }, LANGUAGE),
  });
})();
