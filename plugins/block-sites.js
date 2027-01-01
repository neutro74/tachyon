// Blocks sites (focus time, or keeping a shared proxy tidy). Set pluginOptions['block-sites'].sites, or edit BLOCKED; subdomains are included.
(() => {
  const BLOCKED = tachyon.options?.['block-sites']?.sites ?? ['tiktok.com', 'instagram.com'];
  const blocked = (host) => BLOCKED.some((d) => host === d || host.endsWith('.' + d));
  tachyon.use({
    name: 'block-sites',
    request(req) {
      const host = new URL(req.url).hostname;
      if (!blocked(host)) return;
      if (!req.navigate) return new Response(null, { status: 204 });
      const body = `<!doctype html><meta charset="utf-8"><title>Blocked</title><body style="font:16px system-ui;display:grid;place-items:center;min-height:90vh;margin:0;background:#0d0c12;color:#f2f0ea"><p>${host} is blocked here.</p>`;
      return new Response(body, { status: 403, headers: { 'content-type': 'text/html; charset=utf-8' } });
    },
  });
})();
