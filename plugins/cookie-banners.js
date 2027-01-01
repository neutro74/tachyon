// Hides the common cookie consent banners, and lets the page scroll again.
(() => {
  const CSS = `
    #onetrust-consent-sdk, #CybotCookiebotDialog, #CybotCookiebotDialogBodyUnderlay, .qc-cmp2-container, #didomi-host, .didomi-popup-open #didomi-host,
    #usercentrics-root, .truste_overlay, .truste_box_overlay, #truste-consent-track, .cc-window, .cookie-banner, .cookie-notice, #cookie-banner,
    #cookie-notice, #cookie-law-info-bar, .osano-cm-window, #sp_message_container_id, [id^="sp_message_container_"], .fc-consent-root, #cmpbox, #cmpbox2 { display: none !important }
    html.sp-message-open, body.sp-message-open, body.didomi-popup-open, html.cmpbox-open { overflow: auto !important; position: static !important }
  `;
  tachyon.use({
    name: 'cookie-banners',
    inject(page) {
      return `<style data-plugin="cookie-banners">${CSS}</style>`;
    },
  });
})();
