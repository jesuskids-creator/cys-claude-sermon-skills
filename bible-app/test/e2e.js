// 웹 빌드를 실제로 눌러 보는 점검: npx expo export --platform web && node test/e2e.js [스크린샷 폴더]
// 화면 크기는 W, H, S(배율) 환경 변수로 바꾼다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const out = process.argv[2];
const dist = path.join(__dirname, '../dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const f = path.join(dist, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(dist) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise((k) => srv.listen(0, k));
  const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 393), height: +(process.env.H || 852) }, deviceScaleFactor: +(process.env.S || 1), locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2027-01-03T11:00:00+09:00') });
  p.setDefaultTimeout(5000);
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const tick = (ms = 700) => p.clock.runFor(ms);
  const shot = async (n) => { await tick(); if (out) await p.screenshot({ path: path.join(out, n + '.png') }); };
  const see = async (t) => { await tick(); await p.getByText(t).filter({ visible: true }).first().waitFor({ timeout: 4000 }); };
  const btn = (name, exact = true) => p.getByRole('button', { name, exact }).filter({ visible: true }).first();
  const tab = async (n) => { await p.getByRole('tab', { name: n }).filter({ visible: true }).click(); await tick(); };
  await p.goto(url); await tick(1500);

  await see('오늘 읽을 성경'); await shot('1-today-empty');
  await btn('이번 주 설교노트 쓰기').click(); await tick();
  await p.getByLabel('설교 제목').fill('은혜로 살아가는 사람');
  await p.getByLabel('설교 내용').fill('본문: 엡 2:1-10\n\n죽었던 우리를 살리신 하나님.\n행위가 아니라 선물이다. 롬 5:8\n\n이제는 내가 산 것이 아니다. 갈 2:20');
  await see('한 주 동안 이렇게 만납니다'); await see('허물과 죄로 죽었던'); await shot('2-note');
  await btn('뒤로').click(); await tick();
  await tab('오늘'); await see('은혜로 살아가는 사람'); await see('에베소서 2:1-3');
  await p.getByLabel('한 줄 기도').fill('살리신 은혜를 잊지 않게 하소서');
  await btn('마음에 새기기').click(); await see('마음에 새겼어요');
  await p.evaluate(() => document.querySelectorAll('div').forEach((d) => { if (d.scrollTop) d.scrollTop = 0; })); await shot('3-today');
  await btn('1월 8일 금요일 말씀').click(); await see('로마서 5:8');

  await tab('성경'); await btn('요한복음 1장, 다른 곳 펴기').click(); await tick();
  await shot('4-books');
  await btn(/^로마서\s*16장/).click(); await tick(); await btn('로마서 8장').click(); await tick();
  await see('로마서 8장');
  await p.getByText('그러므로 이제 그리스도 예수 안에').filter({ visible: true }).click(); await tick();
  await btn('노랑 형광펜').click(); await tick();
  await p.getByText('무릇 하나님의 영으로').filter({ visible: true }).click(); await tick(); await shot('5-reader');
  await btn('이번 주 말씀에 넣기').click(); await see(/설교노트에 롬 8:14/);
  await btn('8장을 다 읽었어요').click(); await see('8장을 읽었습니다');

  await btn('성경 찾기').click(); await tick();
  await p.getByLabel('성경 찾기').filter({ visible: true }).last().fill('수고하고 짐'); await see('마태복음 11:28'); await shot('6-search');
  await p.getByLabel('성경 찾기').filter({ visible: true }).last().fill('시 119 105'); await see('시편 119:105 펴기');
  await p.getByText('시편 119:105 펴기').click(); await tick(1000);
  const y = await p.getByText('주의 말씀은 내 발에 등이요').filter({ visible: true }).last().boundingBox();
  assert.ok(y && y.y > 40 && y.y < 700, '찾은 절이 화면에 보여야 한다: ' + JSON.stringify(y)); await shot('7-jump');
  // 합쳐 번역된 절
  await btn('성경 찾기').click(); await tick();
  await p.getByLabel('성경 찾기').filter({ visible: true }).last().fill('시편 92'); await tick(); await p.getByText('시편 92편 펴기').click(); await see('1-3');

  await tab('설교노트'); await see('은혜로 살아가는 사람'); await see(/갈 2:20, 롬 8:14/); await shot('8-notes');
  await tab('기록'); await see('살리신 은혜를 잊지 않게 하소서'); await shot('9-record');
  // 다시 열어도 남아 있는가
  await tick(1000); await p.reload(); await tick(1500); await see('마음에 새겼어요');
  await tab('기록'); await btn('설정').click(); await tick(); await shot('10-settings');
  await p.getByRole('radio', { name: '어둡게' }).click(); await tick();
  await p.getByRole('radio', { name: '가장 크게' }).click(); await tick();
  await p.getByLabel('내보낸 글 붙여 넣기').fill('{"v":1'); await see('이 앱에서 내보낸 글이 아니거나');
  await btn('뒤로').click(); await tick(); await tab('오늘'); await shot('11-dark-large');
  // 다음 주에는 추천 말씀으로
  await p.clock.setFixedTime(new Date('2027-01-11T08:00:00+09:00')); await p.reload(); await tick(1500);
  await see('이번 주 설교노트 쓰기'); await shot('12-next-week');
  const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(wide, false, '가로로 넘치면 안 된다');
  console.log('통과. 콘솔 오류:', errs.length ? errs : '없음');
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
