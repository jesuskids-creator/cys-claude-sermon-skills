import books from './data/books.json' with { type: 'json' };

/** 책 번호(1-66), 장, 시작 절, 끝 절 */
export type Ref = { b: number; c: number; v: number; e: number };

export const BOOKS: { name: string; abbr: string; verses: number[] }[] = books;

const ALIASES: Record<string, number> = {
  시: 19, 요한1서: 62, 요한2서: 63, 요한3서: 64, 요1: 62, 요2: 63, 요3: 64, 계시록: 66, 사도행전: 44, 애가: 25,
};
BOOKS.forEach((b, i) => {
  ALIASES[b.name] = i + 1;
  ALIASES[b.abbr] = i + 1;
});
// "요3"은 요한삼서가 아니라 요한복음 3장으로 읽는 사람이 훨씬 많다.
delete ALIASES['요1'];
delete ALIASES['요2'];
delete ALIASES['요3'];

// 긴 이름부터 맞춰야 "요일"이 "요"로, "예레미야애가"가 "예레미야"로 읽히지 않는다.
const NAMES = Object.keys(ALIASES).sort((a, b) => b.length - a.length).join('|');
const DASH = '[-–—~∼〜]';
const LIST = `\\d{1,3}(?:\\s*${DASH}\\s*\\d{1,3})?(?:\\s*,\\s*\\d{1,3}(?:\\s*${DASH}\\s*\\d{1,3})?(?!\\s*[:장편]))*`;
// 앞 글자가 한글·영문·숫자면 책 이름이 아니다("오전 9:30"의 "전 9:30" 방지).
const RE = new RegExp(
  `(?<![가-힣A-Za-z0-9])(${NAMES})\\s*(\\d{1,3})\\s*(?::\\s*(${LIST})|(?:장|편)(?:\\s*(${LIST})\\s*절)?)`,
  'g',
);

function build(b: number, c: number, list?: string): Ref[] {
  const max = BOOKS[b - 1].verses[c - 1];
  if (!max) return [];
  if (!list) return [{ b, c, v: 1, e: max }];
  return list.split(',').flatMap((part) => {
    const [v, e = v] = part.split(new RegExp(DASH)).map((n) => parseInt(n, 10));
    return v >= 1 && v <= max && e >= v ? [{ b, c, v, e: Math.min(e, max) }] : [];
  });
}

export const refKey = (r: Ref) => `${r.b}:${r.c}:${r.v}-${r.e}`;

/** 글 속의 장절 표기를 나온 순서대로, 중복 없이 찾는다. */
export function findRefs(text: string): Ref[] {
  const seen = new Set<string>();
  const out: Ref[] = [];
  for (const m of text.matchAll(RE)) {
    for (const r of build(ALIASES[m[1]], +m[2], m[3] ?? m[4])) {
      if (!seen.has(refKey(r))) {
        seen.add(refKey(r));
        out.push(r);
      }
    }
  }
  return out;
}

const WHOLE = new RegExp(`^(${NAMES})\\s*(\\d{1,3})?\\s*(?:장|편)?$`);

/** 검색창 입력: "요 3:16", "롬8", "시편" 모두 바로가기로 본다. */
export function parseQuery(q: string): Ref | null {
  const t = q.trim();
  const m = t.match(WHOLE);
  if (m) return build(ALIASES[m[1]], m[2] ? +m[2] : 1)[0] ?? null;
  const spaced = t.match(new RegExp(`^(${NAMES})\\s*(\\d{1,3})\\s+(\\d{1,3})$`));
  if (spaced) return build(ALIASES[spaced[1]], +spaced[2], spaced[3])[0] ?? null;
  return findRefs(t)[0] ?? null;
}

export function label(r: Ref, full = true): string {
  const b = BOOKS[r.b - 1];
  const unit = r.b === 19 ? '편' : '장';
  const whole = r.v === 1 && r.e === b.verses[r.c - 1];
  const name = full ? b.name : b.abbr;
  if (whole) return `${name} ${r.c}${unit}`;
  return `${name} ${r.c}:${r.v}${r.e > r.v ? `-${r.e}` : ''}`;
}
