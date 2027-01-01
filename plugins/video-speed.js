// Speed controls for any video: ] faster, [ slower, \ back to normal.
(() => {
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'video-speed',
    inject: () =>
      run(() => {
        addEventListener(
          'keydown',
          (e) => {
            if (!'[]\\'.includes(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
            const videos = [...document.querySelectorAll('video')];
            if (!videos.length) return;
            for (const v of videos) v.playbackRate = e.key === '\\' ? 1 : Math.min(4, Math.max(0.25, v.playbackRate + (e.key === ']' ? 0.25 : -0.25)));
            let tip = document.getElementById('tc-speed');
            if (!tip) (tip = document.createElement('div')), (tip.id = 'tc-speed'), document.documentElement.append(tip);
            tip.textContent = `${videos[0].playbackRate}x`;
            tip.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:6px 14px;border-radius:10px;background:#000c;color:#fff;font:600 14px system-ui';
            clearTimeout(tip.t);
            tip.t = setTimeout(() => tip.remove(), 1000);
          },
          true,
        );
      }),
  });
})();
