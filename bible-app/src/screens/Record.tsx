import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { textOf } from '../bible';
import { toVerse, useNav } from '../nav';
import { BOOKS, label, type Ref } from '../refs';
import { useStore } from '../store';
import { SERIF, useTheme } from '../theme';
import { H2, Head, IconBtn, MAX, Pick, T } from '../ui';
import { addDays, DAYS, iso, korean, parse } from '../week';

export default function Record() {
  const t = useTheme();
  const { s, today } = useStore();
  const nav = useNav();
  const [list, setList] = useState<'pray' | 'mark' | 'hl'>('pray');
  const [first, setFirst] = useState(`${today.slice(0, 7)}-01`);

  const d0 = parse(first);
  const count = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(d0.getDay()).fill(null), ...Array.from({ length: count }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  const doneIn = cells.filter((d) => d && s.days[d]?.done).length;
  const move = (n: number) => setFirst(iso(new Date(d0.getFullYear(), d0.getMonth() + n, 1)));
  const isNow = first.slice(0, 7) === today.slice(0, 7);

  const readAll = Object.keys(s.read).length;
  const byBook = BOOKS.map(() => 0);
  for (const k of Object.keys(s.read)) byBook[+k.split(':')[0] - 1]++;

  const verseRef = (k: string): Ref => { const [b, c, v] = k.split(':').map(Number); return { b, c, v, e: v }; };
  const order = (a: string, b: string) => { const x = verseRef(a), y = verseRef(b); return x.b - y.b || x.c - y.c || x.v - y.v; };
  const rows: { key: string; ref: Ref; line?: string; date?: string; color?: string }[] =
    list === 'pray'
      ? Object.entries(s.days).filter(([, d]) => d.line.trim()).sort(([a], [b]) => (a < b ? 1 : -1)).map(([k, d]) => ({ key: k, ref: d.ref, line: d.line, date: k }))
      : list === 'mark'
        ? Object.keys(s.marks).sort(order).map((k) => ({ key: k, ref: verseRef(k) }))
        : Object.keys(s.hl).sort(order).map((k) => ({ key: k, ref: verseRef(k), color: t.hl[s.hl[k]] }));
  const empty = { pray: '‘오늘’ 화면에 적은 한 줄 기도가 여기에 쌓입니다.', mark: '성경에서 절을 누르고 책갈피를 꽂으면 여기에 모입니다.', hl: '성경에서 절을 누르고 색을 고르면 여기에 모입니다.' }[list];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Head title="기록"><IconBtn icon="settings-outline" label="설정" onPress={() => nav.navigate('Settings')} /></Head>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 36 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -12 }}>
          <T style={{ flex: 1 }}>{d0.getFullYear()}년 {d0.getMonth() + 1}월, <T bold>{doneIn}일</T> 말씀을 새겼습니다</T>
          <IconBtn icon="chevron-back" size={18} label="지난달" onPress={() => move(-1)} />
          <IconBtn icon="chevron-forward" size={18} label="다음 달" color={isNow ? t.line : t.ink} onPress={() => !isNow && move(1)} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
          {DAYS.map((d) => <T key={d} sub size={13} style={{ width: '14.28%', textAlign: 'center' }} maxFontSizeMultiplier={1.1}>{d}</T>)}
          {cells.map((d, i) => {
            const done = !!d && s.days[d]?.done;
            return (
              <View key={i} style={{ width: '14.28%', height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {d && (
                  <View accessible accessibilityLabel={`${korean(d)}${done ? ' 마침' : ''}`} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? t.hero : undefined, borderWidth: d === today ? 1.5 : 0, borderColor: t.red }}>
                    <T size={14} color={done ? t.onHero : d > today ? t.sub : t.ink} maxFontSizeMultiplier={1.1}>{+d.slice(8)}</T>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <H2 style={{ marginTop: 26 }}>성경 {readAll.toLocaleString()}장 읽음</H2>
        <T sub size={14} style={{ marginBottom: 12 }}>모두 1,189장입니다. 칸을 누르면 그 책을 폅니다.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 }}>
          {BOOKS.map((bk, i) => {
            const f = byBook[i] / bk.verses.length;
            return (
              <View key={bk.abbr} style={{ width: '14.28%', padding: 2 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${bk.name} ${bk.verses.length}장 가운데 ${byBook[i]}장 읽음`} onPress={() => nav.navigate('Tabs', toVerse(i + 1, 1))} style={{ height: 44, borderRadius: 7, overflow: 'hidden', backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
                  {/* 책장이 아래부터 붉게 차오른다 */}
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${f * 100}%`, backgroundColor: t.hero }} />
                  <T size={14} bold={f > 0} color={f >= 0.65 ? t.onHero : t.ink} maxFontSizeMultiplier={1.1}>{bk.abbr}</T>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={{ marginTop: 30, marginBottom: 6 }}>
          <Pick value={list} options={[['pray', '기도'], ['mark', '책갈피'], ['hl', '형광펜']]} onChange={setList} />
        </View>
        {rows.length === 0 && <T sub style={{ marginTop: 10 }}>{empty}</T>}
        {rows.map((r) => (
          <Pressable key={r.key} accessibilityRole="button" onPress={() => nav.navigate('Tabs', toVerse(r.ref.b, r.ref.c, r.ref.v))} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: t.line }}>
            <T size={14} bold color={t.red}>{label(r.ref)}{r.date ? <T size={14} sub>  {korean(r.date)}</T> : null}</T>
            {r.line ? <T style={{ marginTop: 4 }}>{r.line}</T> : (
              <T size={17} style={{ fontFamily: SERIF, lineHeight: 28, marginTop: 3 }}><T size={17} style={{ fontFamily: SERIF, lineHeight: 28, backgroundColor: r.color }}>{textOf(r.ref)}</T></T>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
