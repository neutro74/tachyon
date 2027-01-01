// Alt+R shows just the article: the text and pictures, in a calm column. Alt+R again goes back.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'reader',
    inject: () =>
      run(() => {
        addEventListener(
          'keydown',
          (e) => {
            if (!e.altKey || e.code !== 'KeyR') return;
            e.preventDefault();
            const open = document.getElementById('tc-reader');
            if (open) return open.remove();
            // The block holding the most paragraph text is taken to be the article.
            const score = new Map();
            for (const p of document.querySelectorAll('p')) {
              for (let el = p.parentElement, w = 1; el && w > 0.2; el = el.parentElement, w /= 2) score.set(el, (score.get(el) || 0) + p.innerText.length * w);
            }
            const best = document.querySelector('article') || [...score].sort((a, b) => b[1] - a[1])[0]?.[0];
            if (!best) return;
            const view = document.createElement('div');
            view.id = 'tc-reader';
            view.style.cssText = 'position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#fbf8f1;color:#222';
            const page = document.createElement('div');
            page.style.cssText = 'max-width:680px;margin:0 auto;padding:48px 24px 96px;font:19px/1.7 Georgia,serif';
            const h = document.createElement('h1');
            h.textContent = document.querySelector('h1')?.innerText || document.title;
            page.append(h);
            for (const n of best.querySelectorAll('p,h2,h3,h4,ul,ol,blockquote,pre,figure,img')) {
              if (n.parentElement.closest('p,ul,ol,blockquote,pre,figure,nav,aside,footer') && best.contains(n.parentElement.closest('p,ul,ol,blockquote,pre,figure,nav,aside,footer'))) continue;
              const copy = n.cloneNode(true);
              for (const img of copy.matches('img') ? [copy] : copy.querySelectorAll('img')) (img.style.cssText = 'max-width:100%;height:auto');
              page.append(copy);
            }
            view.append(page);
            document.documentElement.append(view);
          },
          true,
        );
      }),
  });
})();
