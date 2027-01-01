// Skips images, video, audio and web fonts, for slow or metered connections. Remove a kind from SKIP to keep it.
(() => {
  const SKIP = new Set(['image', 'video', 'audio', 'track', 'font']);
  tachyon.use({
    name: 'data-saver',
    request(req) {
      if (SKIP.has(req.destination)) return new Response(null, { status: 204 });
    },
  });
})();
