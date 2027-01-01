// Shows Reddit in its old, much lighter layout.
(() => {
  // Galleries, sign-in and the API stay where they are.
  const KEEP = /^\/(gallery|media|poll|settings|login|register|account|api|svc)(\/|$)/;
  tachyon.use({
    name: 'old-reddit',
    request(req) {
      const u = new URL(req.url);
      if (!req.navigate || (u.hostname !== 'www.reddit.com' && u.hostname !== 'reddit.com') || KEEP.test(u.pathname)) return;
      u.hostname = 'old.reddit.com';
      return u.href;
    },
  });
})();
