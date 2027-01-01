// Gives back right-click, text selection, copy and paste on sites that switch them off.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'allow-copy',
    inject: () =>
      '<style data-plugin="allow-copy">*{user-select:text!important;-webkit-user-select:text!important}</style>' +
      run(() => {
        // Capture first, so the site's handlers never get to cancel these.
        for (const t of ['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart']) addEventListener(t, (e) => e.stopImmediatePropagation(), true);
      }),
  });
})();
