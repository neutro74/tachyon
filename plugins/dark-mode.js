// Makes light sites dark by inverting them, turning pictures and video back. Sites that are already dark are left alone.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'dark-mode',
    inject: () =>
      run(() => {
        const apply = () => {
          const lum = (el) => {
            const m = el && getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
            return !m || m[3] === '0' ? null : (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
          };
          if ((lum(document.body) ?? lum(document.documentElement) ?? 1) < 0.5) return;
          const s = document.createElement('style');
          s.dataset.plugin = 'dark-mode';
          s.textContent = 'html{filter:invert(.92) hue-rotate(180deg);background:#fff}img,video,picture,canvas,iframe,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)}picture img{filter:none}';
          document.documentElement.append(s);
        };
        if (document.readyState === 'loading') addEventListener('DOMContentLoaded', apply);
        else apply();
      }),
  });
})();
