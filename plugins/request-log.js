// Logs every request the service worker makes for proxied pages, for debugging (see the worker's console).
(() => {
  tachyon.use({
    name: 'request-log',
    request(req) {
      console.log(`[request] ${req.method} ${req.destination || 'fetch'} ${req.url}`);
    },
    response(res) {
      console.log(`[response] ${res.status} ${res.url}`);
    },
  });
})();
