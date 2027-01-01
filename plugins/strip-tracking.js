// Removes tracking parameters (utm_*, fbclid, gclid and friends) from addresses before they are fetched.
(() => {
  const TRACKING = /^(utm_|mtm_|hsa_|pk_)|^(fbclid|gclid|dclid|gbraid|wbraid|msclkid|yclid|twclid|ttclid|igshid|mc_cid|mc_eid|_hsenc|_hsmi|mkt_tok|vero_id|oly_enc_id|ref_src|si)$/i;
  // "si" is a share tracker only where it is one.
  const SI_HOSTS = /(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/;
  tachyon.use({
    name: 'strip-tracking',
    request(req) {
      if (req.method !== 'GET') return;
      const u = new URL(req.url);
      let changed = false;
      for (const key of [...u.searchParams.keys()]) {
        if (!TRACKING.test(key) || (key === 'si' && !SI_HOSTS.test(u.hostname))) continue;
        u.searchParams.delete(key);
        changed = true;
      }
      if (changed) return u.href;
    },
  });
})();
