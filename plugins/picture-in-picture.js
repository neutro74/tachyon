// Alt+P pops the largest video out into a floating window.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'picture-in-picture',
    inject: () =>
      run(() => {
        addEventListener(
          'keydown',
          (e) => {
            if (!e.altKey || e.code !== 'KeyP') return;
            e.preventDefault();
            if (document.pictureInPictureElement) return document.exitPictureInPicture();
            const v = [...document.querySelectorAll('video')].filter((x) => x.readyState > 0).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
            if (v) (v.disablePictureInPicture = false), v.requestPictureInPicture().catch(() => {});
          },
          true,
        );
      }),
  });
})();
