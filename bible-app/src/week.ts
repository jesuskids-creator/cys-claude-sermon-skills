import { BOOKS, findRefs, refKey, type Ref } from './refs.ts';

export type Note = { id: string; date: string; title: string; preacher: string; body: string };
export type Scope = 'all' | 'nt' | 'ot' | 'wis';

export const DAYS = ['주일', '월', '화', '수', '목', '금', '토'];
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const sundayOf = (s: string) => addDays(s, -parse(s).getDay());
export const korean = (s: string) => {
  const d = parse(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getDay() ? DAYS[d.getDay()] + '요일' : '주일'}`;
};

/** 설교노트가 없는 주에 쓰는 구절. 장절만 고르고 본문은 성경 데이터에서 가져온다. */
const PICKS = findRefs(`
시 23:1-3, 시 27:1, 시 34:18, 시 37:5-6, 시 42:11, 시 46:1, 시 46:10, 시 51:10, 시 62:1-2, 시 90:12, 시 100:4-5,
시 103:1-2, 시 119:105, 시 121:1-2, 시 126:5-6, 시 139:9-10, 시 143:8, 잠 3:5-6, 잠 4:23, 잠 16:3, 잠 16:9, 전 3:11,
사 26:3, 사 40:31, 사 41:10, 사 43:1-2, 사 55:8-9, 렘 29:11, 렘 33:3, 애 3:22-23, 미 6:8, 합 3:17-18, 습 3:17, 신 31:8, 수 1:9,
마 5:14-16, 마 6:33-34, 마 7:7-8, 마 11:28-30, 마 28:19-20, 막 9:23, 막 10:45, 눅 6:31, 요 1:12, 요 3:16, 요 8:12, 요 10:10, 요 13:34-35, 요 14:6, 요 14:27, 요 15:5, 요 16:33,
롬 5:3-4, 롬 5:8, 롬 8:28, 롬 8:38-39, 롬 12:1-2, 롬 12:12, 롬 15:13, 고전 10:13, 고전 13:4-7, 고전 15:58, 고후 4:16-18, 고후 5:17, 고후 12:9,
갈 2:20, 갈 5:22-23, 갈 6:9, 엡 2:8-10, 엡 3:20-21, 엡 4:32, 빌 1:6, 빌 2:3-4, 빌 4:6-7, 빌 4:11-13, 골 3:23, 살전 5:16-18, 딤후 1:7, 딤후 3:16-17,
히 4:16, 히 11:1, 히 12:1-2, 히 13:8, 약 1:5, 약 1:2-4, 벧전 5:7, 요일 1:9, 요일 4:18-19, 계 3:20, 계 21:4`);

/** 긴 본문은 세 절씩 나눠 여러 날에 걸쳐 읽는다. */
export function chunks(refs: Ref[]): Ref[] {
  const out = new Map<string, Ref>();
  for (const r of refs) {
    for (let v = r.v; v <= r.e; v += 3) {
      const part = { ...r, v, e: Math.min(v + 2, r.e) };
      out.set(refKey(part), part);
    }
  }
  return [...out.values()];
}

export const notesOfWeek = (notes: Note[], day: string) => {
  const s = sundayOf(day);
  const e = addDays(s, 6);
  return notes.filter((n) => n.date >= s && n.date <= e).sort((a, b) => (a.date < b.date ? -1 : 1));
};

export const noteRefs = (n: Note) => findRefs(`${n.title}\n${n.body}`);

export type Daily = { ref: Ref; note?: Note };

/** 월~토 여섯 날에 그 주 설교노트의 말씀을 차례로 놓는다. 주일은 첫 말씀. */
export function dailyFor(day: string, notes: Note[]): Daily {
  const pool: Daily[] = [];
  for (const note of notesOfWeek(notes, day)) for (const ref of chunks(noteRefs(note))) pool.push({ ref, note });
  const n = parse(day).getDay();
  if (pool.length) {
    if (n === 0) return pool[0];
    // 여섯 날보다 많으면 고르게 건너뛰어 노트의 처음부터 끝까지 닿게 한다.
    const i = pool.length > 6 ? Math.round(((n - 1) * (pool.length - 1)) / 5) : (n - 1) % pool.length;
    return pool[i];
  }
  const p = parse(day);
  const serial = Math.floor(Date.UTC(p.getFullYear(), p.getMonth(), p.getDate()) / 864e5);
  return { ref: PICKS[serial % PICKS.length] };
}

export const SCOPES: Record<Scope, { name: string; books: [number, number][] }> = {
  all: { name: '성경 전체', books: [[1, 66]] },
  nt: { name: '신약', books: [[40, 66]] },
  ot: { name: '구약', books: [[1, 39]] },
  wis: { name: '시편·잠언', books: [[19, 20]] },
};

export const chapKey = (b: number, c: number) => `${b}:${c}`;

export function scopeChapters(scope: Scope): { b: number; c: number }[] {
  return SCOPES[scope].books.flatMap(([from, to]) =>
    BOOKS.slice(from - 1, to).flatMap((bk, i) => bk.verses.map((_, c) => ({ b: from + i, c: c + 1 }))),
  );
}

/** 밀린 분량을 쌓지 않는다. 언제나 "아직 안 읽은 다음 장"부터 오늘 몫을 준다. */
export function todayPortion(scope: Scope, perDay: number, read: Record<string, string>, day: string) {
  const all = scopeChapters(scope);
  const doneToday = all.filter((x) => read[chapKey(x.b, x.c)] === day);
  const left = all.filter((x) => !read[chapKey(x.b, x.c)]);
  const next = left.slice(0, Math.max(0, perDay - doneToday.length));
  return { doneToday, next, left: left.length, total: all.length, daysLeft: Math.ceil(left.length / perDay) };
}
