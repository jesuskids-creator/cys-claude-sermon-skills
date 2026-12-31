import load from './data/load.ts';
import { BOOKS, type Ref } from './refs.ts';

export type Verse = { n: number; to: number; text: string };

/** 합쳐 번역된 절("")은 앞 절에 묶어 n~to 범위로 돌려준다. */
export function chapter(b: number, c: number): Verse[] {
  const out: Verse[] = [];
  load[b - 1]()[c - 1].forEach((text, i) => {
    if (text) out.push({ n: i + 1, to: i + 1, text });
    else out[out.length - 1].to = i + 1;
  });
  return out;
}

export const versesOf = (r: Ref) => chapter(r.b, r.c).filter((v) => v.to >= r.v && v.n <= r.e);
export const textOf = (r: Ref) => versesOf(r).map((v) => v.text).join(' ');

export type Hit = { b: number; c: number; v: number; text: string };

/** 띄어 쓴 낱말이 모두 들어 있는 절을 찾는다. */
export function search(q: string, from = 1, to = 66, limit = 200): { total: number; hits: Hit[] } {
  const words = q.trim().split(/\s+/).filter(Boolean);
  const hits: Hit[] = [];
  let total = 0;
  if (!words.length) return { total, hits };
  for (let b = from; b <= to; b++) {
    load[b - 1]().forEach((ch, c) =>
      ch.forEach((text, v) => {
        if (text && words.every((w) => text.includes(w))) {
          total++;
          if (hits.length < limit) hits.push({ b, c: c + 1, v: v + 1, text });
        }
      }),
    );
  }
  return { total, hits };
}

export function step(b: number, c: number, by: 1 | -1): { b: number; c: number } | null {
  if (by === 1) return c < BOOKS[b - 1].verses.length ? { b, c: c + 1 } : b < 66 ? { b: b + 1, c: 1 } : null;
  return c > 1 ? { b, c: c - 1 } : b > 1 ? { b: b - 1, c: BOOKS[b - 2].verses.length } : null;
}
