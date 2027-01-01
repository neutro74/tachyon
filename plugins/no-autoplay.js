// Stops video and audio from starting by themselves; they play once you click or press a key.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'no-autoplay',
    inject: () =>
      run(() => {
        let touched = 0;
        for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => (touched = Date.now()), true);
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          if (Date.now() - touched > 1500 && this.paused) return Promise.reject(new DOMException('Autoplay is off', 'NotAllowedError'));
          return play.call(this);
        };
        // autoplay="" starts without calling play().
        addEventListener('play', (e) => Date.now() - touched > 1500 && e.target.pause(), true);
      }),
  });
})();
