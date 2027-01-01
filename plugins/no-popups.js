// Blocks windows that open without a click, and ignores "are you sure you want to leave" prompts.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'no-popups',
    inject: () =>
      run(() => {
        let clicked = 0;
        addEventListener('click', (e) => e.isTrusted && (clicked = Date.now()), true);
        const open = window.open;
        window.open = function (...args) {
          return Date.now() - clicked < 1000 ? ((clicked = 0), open.apply(this, args)) : null;
        };
        addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true);
      }),
  });
})();
