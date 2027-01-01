// Skips sponsor segments in YouTube videos, using the SponsorBlock database (sponsor.ajay.app).
// Only the first four characters of the video id's hash are sent to it.
(() => {
  const CATEGORIES = ['sponsor', 'selfpromo', 'interaction'];
  // The function runs in the page, before the site's own scripts.
  const run = (fn, ...args) => `<script>(${fn})(...${JSON.stringify(args).replace(/</g, '\\u003c')})</script>`;

  tachyon.use({
    name: 'sponsorblock',
    inject(page) {
      if (!/(^|\.)youtube(-nocookie)?\.com$/.test(new URL(page.url).hostname)) return '';
      return run((categories) => {
        let id = '';
        let segments = [];
        const videoId = () => (/[?&]v=([\w-]{11})|\/(?:embed|shorts)\/([\w-]{11})/.exec(location.href) || []).slice(1).find(Boolean) || '';
        const load = async (want) => {
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(want)));
          const prefix = [...hash.slice(0, 2)].map((b) => b.toString(16).padStart(2, '0')).join('');
          const r = await fetch(`https://sponsor.ajay.app/api/skipSegments/${prefix}?categories=${encodeURIComponent(JSON.stringify(categories))}`);
          if (!r.ok) return;
          const found = (await r.json()).find((v) => v.videoID === want);
          if (id === want) segments = found ? found.segments.map((s) => s.segment) : [];
        };
        addEventListener(
          'timeupdate',
          (e) => {
            const v = e.target;
            const now = videoId();
            if (now !== id) {
              id = now;
              segments = [];
              if (id) load(id).catch(() => {});
            }
            if (v.closest?.('.ad-showing')) return;
            const hit = segments.find(([a, b]) => v.currentTime >= a && v.currentTime < b - 0.5);
            if (hit) v.currentTime = hit[1];
          },
          true,
        );
      }, CATEGORIES);
    },
  });
})();
