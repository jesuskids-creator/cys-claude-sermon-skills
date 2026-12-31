import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOOKS, findRefs, label, parseQuery } from '../src/refs.ts';
import { addDays, chunks, dailyFor, sundayOf, todayPortion } from '../src/week.ts';

const show = (t) => findRefs(t).map((r) => label(r, false));
const book = (i) => JSON.parse(readFileSync(new URL(`../src/data/bible/${String(i).padStart(2, '0')}.json`, import.meta.url)));

test('성경 데이터: 66권 1,189장 31,102절, 목록과 본문의 절 수가 같다', () => {
  let ch = 0, vs = 0;
  BOOKS.forEach((b, i) => {
    const d = book(i + 1);
    assert.deepEqual(d.map((c) => c.length), b.verses, b.name);
    d.forEach((c) => assert.ok(c[0], b.name));
    ch += d.length;
    vs += d.reduce((n, c) => n + c.length, 0);
  });
  assert.deepEqual([BOOKS.length, ch, vs], [66, 1189, 31102]);
});

test('장절 표기를 읽는다', () => {
  assert.deepEqual(show('요 3:16'), ['요 3:16']);
  assert.deepEqual(show('요한복음 3장 16절 말씀'), ['요 3:16']);
  assert.deepEqual(show('본문: 롬8:28-30, 고전 13:4~7'), ['롬 8:28-30', '고전 13:4-7']);
  assert.deepEqual(show('엡 2:8, 10 그리고 시편 23편'), ['엡 2:8', '엡 2:10', '시 23편']);
  assert.deepEqual(show('요일 4:18 / 요한1서 1:9 / 예레미야애가 3:22-23'), ['요일 4:18', '요일 1:9', '애 3:22-23']);
  assert.deepEqual(show('(창 1:1) 창세기 1:1'), ['창 1:1']);
  assert.deepEqual(show('마태복음 5장 3-10절'), ['마 5:3-10']);
});

test('시각과 없는 장절은 말씀으로 읽지 않는다', () => {
  assert.deepEqual(show('오전 9:30 예배, 저녁 7:30, 3:16'), []);
  assert.deepEqual(show('요 22:1, 창 51:1, 요 3:99, 롬 8:30-28'), []);
});

test('검색창 바로가기', () => {
  assert.equal(label(parseQuery('롬8')), '로마서 8장');
  assert.equal(label(parseQuery('요 3 16')), '요한복음 3:16');
  assert.equal(label(parseQuery('시편')), '시편 1편');
  assert.equal(parseQuery('사랑'), null);
  assert.equal(parseQuery('전도'), null);
});

test('주일 설교노트가 그 주 월~토의 말씀이 된다', () => {
  const sun = '2027-01-03';
  assert.equal(sundayOf('2027-01-09'), sun);
  const note = { id: '1', date: sun, title: '은혜로', preacher: '', body: '본문 엡 2:1-10\n롬 5:8\n갈 2:20' };
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => label(dailyFor(addDays(sun, i), [note]).ref, false));
  assert.deepEqual(week, ['엡 2:1-3', '엡 2:1-3', '엡 2:4-6', '엡 2:7-9', '엡 2:10', '롬 5:8', '갈 2:20']);
  assert.equal(dailyFor(addDays(sun, 7), [note]).note, undefined, '다음 주에는 넘어가지 않는다');
});

test('말씀이 여섯보다 많으면 처음부터 끝까지 고르게 고른다', () => {
  const note = { id: '1', date: '2027-01-03', title: '', preacher: '', body: '요 1:1-51' };
  const days = [1, 2, 3, 4, 5, 6].map((i) => dailyFor(addDays('2027-01-03', i), [note]).ref.v);
  assert.equal(chunks(findRefs(note.body)).length, 17);
  assert.equal(new Set(days).size, 6);
  assert.deepEqual([days[0], days[5]], [1, 49]);
});

test('추천 말씀은 노트가 없어도 매일 있고, 같은 날에는 같다', () => {
  for (let i = 0; i < 400; i++) assert.ok(dailyFor(addDays('2026-12-31', i), []).ref);
  assert.deepEqual(dailyFor('2027-02-01', []), dailyFor('2027-02-01', []));
});

test('통독은 밀린 분량을 쌓지 않는다', () => {
  const read = { '40:1': '2027-01-01', '40:2': '2027-01-05' };
  const p = todayPortion('nt', 3, read, '2027-01-05');
  assert.deepEqual(p.next, [{ b: 40, c: 3 }, { b: 40, c: 4 }]);
  assert.deepEqual([p.total, p.left, p.daysLeft], [260, 258, 86]);
});
