// Your own CSS, per site. Add entries to STYLES: a hostname pattern and the CSS for it.
(() => {
  const STYLES = [
    [/./, ''], // every site
    [/(^|\.)wikipedia\.org$/, '.vector-body { font-size: 17px !important; line-height: 1.7 !important }'],
  ];
  tachyon.use({
    name: 'custom-css',
    inject(page) {
      const host = new URL(page.url).hostname;
      const css = STYLES.filter(([re]) => re.test(host)).map(([, c]) => c).join('\n').trim();
      if (css) return `<style data-plugin="custom-css">${css.replace(/<\/style/gi, '<\\/style')}</style>`;
    },
  });
})();
