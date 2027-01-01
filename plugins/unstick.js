// Alt+U removes floating headers, footers and overlays from the page you are reading.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'unstick',
    inject: () =>
      run(() => {
        addEventListener(
          'keydown',
          (e) => {
            if (!e.altKey || e.code !== 'KeyU') return;
            e.preventDefault();
            for (const el of document.body.querySelectorAll('*')) {
              if (/^(fixed|sticky)$/.test(getComputedStyle(el).position)) el.style.setProperty('display', 'none', 'important');
            }
            for (const el of [document.documentElement, document.body]) el.style.setProperty('overflow', 'auto', 'important');
          },
          true,
        );
      }),
  });
})();
