import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { chapter, step } from '../bible';
import { copy, hush, share, speak, thud, tick } from '../device';
import { useNav, type Tabs } from '../nav';
import { BOOKS, label, type Ref } from '../refs';
import { useStore, vKey } from '../store';
import { HL_NAMES, SERIF, useTheme } from '../theme';
import { Btn, IconBtn, MAX, T, useToast } from '../ui';
import { chapKey, notesOfWeek } from '../week';
import { newNote } from './Notes';

/** 고른 절을 이어진 묶음으로 만든다: 3,4,5,9 → 3-5, 9 */
function groups(b: number, c: number, picked: { n: number; to: number }[]): Ref[] {
  const out: Ref[] = [];
  for (const p of [...picked].sort((x, y) => x.n - y.n)) {
    const last = out[out.length - 1];
    if (last && last.e + 1 === p.n) last.e = p.to;
    else out.push({ b, c, v: p.n, e: p.to });
  }
  return out;
}

export default function Reader({ route }: BottomTabScreenProps<Tabs, '성경'>) {
  const t = useTheme();
  const { s, set, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const focused = useIsFocused();
  const top = useSafeAreaInsets().top;
  const { b, c } = s.last;
  const verses = chapter(b, c);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ys = useRef<Record<number, number>>({});
  const [goal, setGoal] = useState<number | null>(null);
  const [sel, setSel] = useState<number[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [talking, setTalking] = useState(false);
  const p = route.params;

  const open = (x: { b: number; c: number }, v?: number) => {
    ys.current = {};
    setSel([]);
    setGoal(v ?? null);
    set(() => ({ last: x }));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  useEffect(() => { if (p) open({ b: p.b, c: p.c }, p.v); }, [p?.at]);
  useEffect(() => { hush(); setTalking(false); setAt(null); return hush; }, [b, c, focused]);

  // 찾아온 절의 위치가 정해지면 그곳으로 간다.
  const jump = () => {
    if (goal === null) return;
    const v = verses.find((x) => x.to >= goal && x.n <= goal);
    const y = v && ys.current[v.n];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 90), animated: false });
  };
  useEffect(() => { const id = setTimeout(jump, 60); return () => clearTimeout(id); }, [goal, b, c, p?.at]);

  const picked = verses.filter((v) => sel.includes(v.n));
  const refs = groups(b, c, picked);
  const pickedText = () =>
    refs.map((r) => `${verses.filter((v) => v.n >= r.v && v.to <= r.e).map((v) => v.text).join(' ')}\n(${label(r)}, 개역한글)`).join('\n\n');
  const paint = (i: number | null) => {
    set((x) => {
      const hl = { ...x.hl };
      for (const v of picked) { if (i === null) delete hl[vKey(b, c, v.n)]; else hl[vKey(b, c, v.n)] = i; }
      return { hl };
    });
    setSel([]);
  };
  const marked = picked.length > 0 && picked.every((v) => s.marks[vKey(b, c, v.n)]);
  const mark = () => {
    set((x) => {
      const marks = { ...x.marks };
      for (const v of picked) { if (marked) delete marks[vKey(b, c, v.n)]; else marks[vKey(b, c, v.n)] = today; }
      return { marks };
    });
    toast(marked ? '책갈피를 뺐습니다' : '책갈피를 꽂았습니다');
    setSel([]);
  };
  const toNote = () => {
    const line = refs.map((r) => label(r, false)).join(', ');
    const week = notesOfWeek(s.notes, today);
    const id = week.length ? week[week.length - 1].id : newNote(set, today);
    set((x) => ({ notes: x.notes.map((n) => (n.id === id ? { ...n, body: n.body ? `${n.body}\n${line}` : line } : n)) }));
    toast(`이번 주 설교노트에 ${line}을 적었습니다`);
    setSel([]);
  };

  const key = chapKey(b, c);
  const read = !!s.read[key];
  const prev = step(b, c, -1);
  const next = step(b, c, 1);
  const unit = b === 19 ? '편' : '장';
  const lh = s.size * 1.8;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: top + 4, borderBottomWidth: 1, borderColor: t.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${BOOKS[b - 1].name} ${c}${unit}, 다른 곳 펴기`}
            onPress={() => nav.navigate('Books', { b })}
            style={{ flex: 1, minHeight: 48, justifyContent: 'center', paddingLeft: 8 }}
          >
            <T size={21} bold numberOfLines={1}>{BOOKS[b - 1].name} {c}{unit} <T size={15} color={t.red}>▾</T></T>
          </Pressable>
          <IconBtn
            icon={talking ? 'stop-circle-outline' : 'volume-high-outline'}
            label={talking ? '그만 듣기' : '이 장 듣기'}
            onPress={() => {
              if (talking) { hush(); setTalking(false); setAt(null); return; }
              setTalking(true);
              // 고른 절이 있으면 그 절부터 읽는다.
              const from = sel.length ? verses.findIndex((v) => v.n === Math.min(...sel)) : 0;
              const list = verses.slice(from).filter((v) => v.text !== '(없음)');
              setSel([]);
              speak(list.map((v) => v.text), (i) => { setAt(i === null ? null : list[i].n); if (i === null) setTalking(false); });
            }}
          />
          <IconBtn icon="search" label="성경 찾기" onPress={() => nav.navigate('Search')} />
        </View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ paddingVertical: 18, width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
        {verses.map((v) => {
          const k = vKey(b, c, v.n);
          const on = sel.includes(v.n);
          const color = s.hl[k];
          const hit = goal !== null && v.n <= goal && v.to >= goal;
          return (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onLayout={(e) => { ys.current[v.n] = e.nativeEvent.layout.y; if (hit) jump(); }}
              onPress={() => { tick(); setSel((x) => (on ? x.filter((n) => n !== v.n) : [...x, v.n])); }}
              style={{ flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 5, backgroundColor: on || at === v.n ? t.soft : undefined }}
            >
              <T size={13} bold={hit} color={hit || s.marks[k] ? t.red : t.sub} style={{ width: v.to > v.n ? 42 : 30, lineHeight: lh }}>
                {v.to > v.n ? `${v.n}-${v.to}` : v.n}
              </T>
              <T size={s.size} style={{ flex: 1, fontFamily: SERIF, lineHeight: lh }}>
                <T size={s.size} style={{ fontFamily: SERIF, lineHeight: lh, backgroundColor: color === undefined ? undefined : t.hl[color], textDecorationLine: on ? 'underline' : 'none' }}>{v.text}</T>
              </T>
            </Pressable>
          );
        })}
        <View style={{ padding: 20, gap: 10, marginTop: 14 }}>
          <Btn
            kind={read ? 'soft' : 'solid'}
            icon={read ? 'checkmark' : undefined}
            title={read ? `${c}${unit}을 읽었습니다` : `${c}${unit}을 다 읽었어요`}
            onPress={() => {
              if (!read) thud();
              set((x) => { const r = { ...x.read }; if (read) delete r[key]; else r[key] = today; return { read: r }; });
            }}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="soft" disabled={!prev} title={prev ? `${BOOKS[prev.b - 1].abbr} ${prev.c}` : '처음'} icon="chevron-back" style={{ flex: 1 }} onPress={() => prev && open(prev)} />
            <Btn kind="soft" disabled={!next} title={next ? `${BOOKS[next.b - 1].abbr} ${next.c}` : '끝'} icon="chevron-forward" style={{ flex: 1 }} onPress={() => next && open(next)} />
          </View>
        </View>
      </ScrollView>

      {sel.length > 0 && (
        <View style={{ borderTopWidth: 1, borderColor: t.line, backgroundColor: t.bg, paddingTop: 8, paddingBottom: 6 }}>
          <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T bold size={15} numberOfLines={1} style={{ flex: 1, paddingLeft: 8 }}>{refs.map((r) => label(r, false)).join(', ')}</T>
              <IconBtn icon="close" label="고르기 취소" onPress={() => setSel([])} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {t.hl.map((color, i) => (
                <Pressable key={color} accessibilityRole="button" accessibilityLabel={`${HL_NAMES[i]} 형광펜`} onPress={() => paint(i)} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color, borderWidth: 1, borderColor: t.line }} />
                </Pressable>
              ))}
              {picked.some((v) => s.hl[vKey(b, c, v.n)] !== undefined) && <IconBtn icon="color-wand-outline" label="형광펜 지우기" onPress={() => paint(null)} />}
              <IconBtn icon={marked ? 'bookmark' : 'bookmark-outline'} label={marked ? '책갈피 빼기' : '책갈피'} onPress={mark} />
              <IconBtn icon="copy-outline" label="복사" onPress={async () => { toast(await copy(pickedText())); setSel([]); }} />
              <IconBtn icon="share-outline" label="나누기" onPress={async () => toast(await share(pickedText()))} />
            </View>
            <Btn kind="soft" icon="create-outline" title="이번 주 말씀에 넣기" onPress={toNote} style={{ marginTop: 4, minHeight: 44 }} />
          </View>
        </View>
      )}
    </View>
  );
}
