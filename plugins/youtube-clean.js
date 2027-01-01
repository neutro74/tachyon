// Hides YouTube Shorts shelves, end-screen cards and the other things laid over videos.
(() => {
  const CSS = `
    ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytd-mini-guide-entry-renderer[aria-label="Shorts"],
    ytd-guide-entry-renderer:has(a[title="Shorts"]), grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
    .ytp-ce-element, .ytp-cards-teaser, .ytp-pause-overlay, .iv-branding, ytd-merch-shelf-renderer, ytd-ticket-shelf-renderer { display: none !important }
  `;
  tachyon.use({
    name: 'youtube-clean',
    inject(page) {
      if (!/(^|\.)youtube\.com$/.test(new URL(page.url).hostname)) return '';
      return `<style data-plugin="youtube-clean">${CSS}</style>`;
    },
  });
})();
