// 앱 아이콘 만들기: node scripts/icons.js (Playwright 필요)
const { chromium } = require('playwright');
// 펼친 성경과 그 위로 드리운 가름끈
const art = (k) => `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">
  <path d="M500 318C420 262 300 250 196 268V732C300 714 420 726 500 782Z" fill="#fff"/>
  <path d="M524 318C604 262 724 250 828 268V732C724 714 604 726 524 782Z" fill="#fff"/>
  <path d="M604 180H700V604L652 556L604 604Z" fill="#A8141F" stroke="#fff" stroke-width="0"/>
  <path d="M604 180H700V276C668 272 636 274 604 281Z" fill="#fff"/>
</g>`;
const svg = (bg, k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">${bg ? '<rect width="1024" height="1024" fill="#A8141F"/>' : ''}${art(k)}</svg>`;
(async () => {
  const b = await chromium.launch();
  for (const [file, px, bg, k] of [['icon', 1024, true, 1], ['icon-foreground', 1024, false, 0.68], ['favicon', 64, true, 1.1]]) {
    const p = await b.newPage({ viewport: { width: px, height: px } });
    await p.setContent(`<style>*{margin:0}body{width:${px}px;height:${px}px}</style>${svg(bg, k)}`);
    await p.screenshot({ path: `assets/${file}.png`, omitBackground: !bg });
  }
  await b.close();
})();
