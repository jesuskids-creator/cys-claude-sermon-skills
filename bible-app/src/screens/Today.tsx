import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { textOf } from '../bible';
import { hush, quote, share, speak, thud } from '../device';
import { toVerse, useNav } from '../nav';
import { BOOKS, label } from '../refs';
import { useStore } from '../store';
import { SERIF, useTheme } from '../theme';
import { Btn, H2, IconBtn, MAX, T, useToast } from '../ui';
import { addDays, dailyFor, DAYS, korean, notesOfWeek, SCOPES, sundayOf, todayPortion } from '../week';
import { newNote } from './Notes';

export default function Today() {
  const t = useTheme();
  const { s, set, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const top = useSafeAreaInsets().top;
  const [day, setDay] = useState(today);
  const [talking, setTalking] = useState(false);
  useEffect(() => setDay(today), [today]);
  useEffect(() => { hush(); setTalking(false); return hush; }, [day]);

  const log = s.days[day];
  const planned = dailyFor(day, s.notes);
  // 이미 마친 날은 그날 읽은 말씀을 그대로 보여 준다.
  const ref = log?.done ? log.ref : planned.ref;
  const sun = sundayOf(today);
  const portion = todayPortion(s.scope, s.perDay, s.read, today);
  const hasNote = notesOfWeek(s.notes, today).length > 0;

  const write = (p: Partial<{ done: boolean; line: string }>) =>
    set((x) => ({ days: { ...x.days, [day]: { ...(x.days[day] ?? { done: false, line: '' }), ref, ...p } } }));

  const big = Math.min(s.size + 6, 31); // 가장 큰 글자에서도 단추가 화면 밖으로 멀리 밀리지 않게
  const go = (b: number, c: number, v?: number) => nav.navigate('Tabs', toVerse(b, c, v));

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={{ backgroundColor: t.hero, paddingTop: top + 14 }}>
          <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 26 }}>
            <View style={{ flexDirection: 'row' }}>
              {DAYS.map((name, i) => {
                const d = addDays(sun, i);
                const on = d === day;
                const done = s.days[d]?.done;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={`${korean(d)} 말씀${done ? ', 마침' : ''}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setDay(d)}
                    style={{ flex: 1, alignItems: 'center', minHeight: 62, gap: 7, paddingTop: 4 }}
                  >
                    <T size={14} bold={on || d === today} color={on ? t.onHero : t.heroSub} maxFontSizeMultiplier={1.2}>{name}</T>
                    {/* 가름끈: 고른 날은 길게, 마친 날은 채워서 */}
                    <View style={{ width: 9, height: on ? 34 : 18, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: done ? t.onHero : 'transparent', borderWidth: 1.5, borderColor: on || done ? t.onHero : t.heroLine }} />
                  </Pressable>
                );
              })}
            </View>

            <T size={15} color={t.heroSub} style={{ marginTop: 20 }}>
              {korean(day)}{planned.note && !log?.done ? ` · ${planned.note.title || '설교노트'}` : ''}
            </T>
            <Pressable accessibilityRole="link" accessibilityHint="성경에서 앞뒤 말씀을 봅니다" onPress={() => go(ref.b, ref.c, ref.v)}>
              <T size={big} color={t.onHero} style={{ fontFamily: SERIF, lineHeight: big * 1.65, marginTop: 8 }}>{textOf(ref)}</T>
              <T bold color={t.onHero} style={{ marginTop: 14 }}>{label(ref)}</T>
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, gap: 4 }}>
              <Btn
                kind="hero"
                icon={log?.done ? 'checkmark' : undefined}
                title={log?.done ? '마음에 새겼어요' : '마음에 새기기'}
                onPress={() => { if (!log?.done) thud(); write({ done: !log?.done }); }}
                style={{ flex: 1, marginRight: 8 }}
              />
              <IconBtn
                icon={talking ? 'stop-circle-outline' : 'volume-high-outline'}
                label={talking ? '그만 듣기' : '말씀 듣기'}
                color={t.onHero}
                onPress={() => {
                  if (talking) { hush(); setTalking(false); } else {
                    setTalking(true);
                    speak([textOf(ref)], (i) => setTalking(i !== null));
                  }
                }}
              />
              <IconBtn icon="share-outline" label="말씀 나누기" color={t.onHero} onPress={async () => toast(await share(quote(ref)))} />
            </View>
          </View>
        </View>

        <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20 }}>
          <H2 style={{ marginTop: 26 }}>한 줄 기도</H2>
          <TextInput
            accessibilityLabel="한 줄 기도"
            value={log?.line ?? ''}
            onChangeText={(line) => write({ line })}
            placeholder="이 말씀 앞에서 드리고 싶은 말"
            placeholderTextColor={t.sub}
            multiline
            style={{ minHeight: 76, borderRadius: 12, padding: 14, fontSize: 16, lineHeight: 24, color: t.ink, backgroundColor: t.soft, textAlignVertical: 'top' }}
          />

          {!hasNote && (
            <View style={{ marginTop: 30 }}>
              <H2>주일 설교를 한 주 동안</H2>
              <T sub style={{ marginBottom: 14 }}>설교노트에 “롬 8:28”처럼 적으면 본문이 바로 붙고, 월요일부터 토요일까지 하루 한 말씀으로 돌아옵니다.</T>
              <Btn kind="soft" icon="create-outline" title="이번 주 설교노트 쓰기" onPress={() => nav.navigate('Note', { id: newNote(set, today) })} />
            </View>
          )}

          <H2 style={{ marginTop: 30 }}>오늘 읽을 성경</H2>
          {portion.left === 0 ? (
            <T sub>{SCOPES[s.scope].name} 통독을 마쳤습니다. 설정에서 다음 통독을 고르세요.</T>
          ) : portion.next.length === 0 ? (
            <T sub>오늘 몫 {portion.doneToday.length}장을 다 읽었습니다.</T>
          ) : (
            <>
              {portion.next.map((x) => (
                <Pressable
                  key={`${x.b}:${x.c}`}
                  accessibilityRole="button"
                  onPress={() => go(x.b, x.c)}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderColor: t.line }}
                >
                  <T size={18} style={{ flex: 1 }}>{BOOKS[x.b - 1].name} {x.c}{x.b === 19 ? '편' : '장'}</T>
                  <T sub size={15}>읽기</T>
                </Pressable>
              ))}
              <T sub size={14} style={{ marginTop: 10 }}>
                {SCOPES[s.scope].name} {portion.total}장 가운데 {portion.total - portion.left}장 읽음. 하루 {s.perDay}장이면 {portion.daysLeft.toLocaleString()}일 남았습니다.
              </T>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
