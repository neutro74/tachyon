// Your own CSS, per site. Set pluginOptions['custom-css'] = { css, sites } (no sites: every site), or
// add entries to STYLES: a hostname pattern and the CSS for it.
(() => {
  const options = tachyon.options?.['custom-css'];
  const on = (sites, host) => !sites?.length || sites.some((d) => host === d || host.endsWith('.' + d));
  const STYLES = [
    // [/(^|\.)wikipedia\.org$/, '.vector-body { font-size: 17px !important }'],
  ];
  tachyon.use({
    name: 'custom-css',
    inject(page) {
      const host = new URL(page.url).hostname;
      const parts = STYLES.filter(([re]) => re.test(host)).map(([, c]) => c);
      if (options?.css && on(options.sites, host)) parts.push(options.css);
      const css = parts.join('\n').trim();
      if (css) return `<style data-plugin="custom-css">${css.replace(/<\/style/gi, '<\\/style')}</style>`;
    },
  });
})();
