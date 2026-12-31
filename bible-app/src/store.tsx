import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Ref } from './refs';
import { iso, type Note, type Scope } from './week';

export type DayLog = { done: boolean; ref: Ref; line: string };
export type State = {
  v: 1;
  theme: 'system' | 'light' | 'dark';
  size: number;
  hl: Record<string, number>; // "권:장:절" → 색 번호
  marks: Record<string, string>; // "권:장:절" → 날짜
  read: Record<string, string>; // "권:장" → 날짜
  days: Record<string, DayLog>;
  notes: Note[];
  scope: Scope;
  perDay: number;
  remind: { on: boolean; h: number };
  last: { b: number; c: number };
};

const KEY = 'hanju.v1';
export const INITIAL: State = {
  v: 1, theme: 'system', size: 19, hl: {}, marks: {}, read: {}, days: {}, notes: [],
  scope: 'nt', perDay: 1, remind: { on: false, h: 7 }, last: { b: 43, c: 1 },
};

/** 저장본·백업 글을 검사해 읽는다. 앱의 자료가 아니면 null. */
export function decode(raw: string): State | null {
  try {
    const d = JSON.parse(raw);
    if (d?.v !== 1 || !Array.isArray(d.notes) || typeof d.days !== 'object' || typeof d.read !== 'object') return null;
    return { ...INITIAL, ...d };
  } catch {
    return null;
  }
}

type Update = (fn: (s: State) => Partial<State>) => void;
type Ctx = { s: State; set: Update; today: string };
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

export function StoreProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const [s, setS] = useState<State | null>(null);
  const [today, setToday] = useState(iso(new Date()));
  const latest = useRef<State | null>(null);
  const saved = useRef<State | null>(null);

  useEffect(() => {
    (async () => {
      let next = INITIAL;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        const d = raw ? decode(raw) : null;
        // 읽을 수 없는 저장본은 덮어쓰기 전에 따로 남긴다.
        if (raw && !d) await AsyncStorage.setItem(`${KEY}.broken`, raw);
        if (d) next = d;
      } catch (e) {
        console.warn('저장된 기록을 읽지 못했습니다', e);
      }
      saved.current = next;
      setS(next);
      onReady();
    })();
  }, []);

  useEffect(() => {
    if (!s) return;
    latest.current = s;
    const flush = () => {
      if (latest.current && latest.current !== saved.current) {
        const snap = latest.current;
        AsyncStorage.setItem(KEY, JSON.stringify(snap)).then(
          () => { saved.current = snap; },
          (e) => console.warn('기록을 저장하지 못했습니다', e),
        );
      }
    };
    const t = setTimeout(flush, 300);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') setToday(iso(new Date()));
      else flush();
    });
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [s]);

  // 앱을 켜 둔 채 자정을 넘겨도 오늘이 바뀐다.
  useEffect(() => {
    const t = setInterval(() => setToday(iso(new Date())), 60_000);
    return () => clearInterval(t);
  }, []);

  const value = useMemo(
    () => s && { s, today, set: ((fn) => setS((p) => p && { ...p, ...fn(p) })) as Update },
    [s, today],
  );
  return value ? <C.Provider value={value}>{children}</C.Provider> : null;
}

export const vKey = (b: number, c: number, v: number) => `${b}:${c}:${v}`;
