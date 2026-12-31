import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { textOf } from '../bible';
import { quote, share } from '../device';
import { toVerse, type Root } from '../nav';
import { label } from '../refs';
import { useStore } from '../store';
import { SERIF, useTheme } from '../theme';
import { Btn, GROW, H2, IconBtn, MAX, T, useToast } from '../ui';
import { addDays, dailyFor, DAYS, korean, noteRefs, sundayOf, type Note } from '../week';

export default function NoteEdit({ route, navigation }: NativeStackScreenProps<Root, 'Note'>) {
  const t = useTheme();
  const { s, set, today } = useStore();
  const toast = useToast();
  const pad = useSafeAreaInsets();
  const { id } = route.params;
  const note = s.notes.find((n) => n.id === id);
  const [asking, setAsking] = useState(false);

  // 아무것도 적지 않고 나가면 빈 노트를 남기지 않는다.
  const latest = useRef(note);
  latest.current = note;
  useEffect(() => () => {
    const n = latest.current;
    if (n && !n.title.trim() && !n.preacher.trim() && !n.body.trim()) set((x) => ({ notes: x.notes.filter((y) => y.id !== id) }));
  }, []);

  if (!note) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  const edit = (p: Partial<Note>) => set((x) => ({ notes: x.notes.map((n) => (n.id === id ? { ...n, ...p } : n)) }));
  const refs = noteRefs(note);
  const sun = sundayOf(note.date);
  const field = { fontSize: 17, color: t.ink, paddingVertical: 10 } as const;

  const send = async () => {
    const head = [note.title, [korean(note.date), note.preacher].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
    toast(await share([head, note.body.trim(), ...refs.map(quote)].filter(Boolean).join('\n\n')));
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: pad.top + 4, width: '100%', maxWidth: MAX, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
        <IconBtn icon="chevron-back" label="뒤로" onPress={() => navigation.goBack()} />
        <View style={{ flex: 1 }} />
        <IconBtn icon="share-outline" label="노트 나누기" onPress={send} />
        <IconBtn icon="trash-outline" label="노트 지우기" onPress={() => setAsking(true)} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: pad.bottom + 40 }}>
        {asking && (
          <View style={{ backgroundColor: t.soft, borderRadius: 12, padding: 16, marginBottom: 12, gap: 12 }}>
            <T>이 노트를 지울까요? 되돌릴 수 없습니다.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn kind="soft" title="그대로 두기" onPress={() => setAsking(false)} style={{ flex: 1, backgroundColor: t.bg }} />
              <Btn title="지우기" onPress={() => { set((x) => ({ notes: x.notes.filter((n) => n.id !== id) })); navigation.goBack(); }} style={{ flex: 1 }} />
            </View>
          </View>
        )}
        <TextInput accessibilityLabel="설교 제목" value={note.title} onChangeText={(title) => edit({ title })} placeholder="설교 제목" placeholderTextColor={t.sub} multiline style={[{ fontSize: 26, lineHeight: 35, fontWeight: '700', color: t.ink, paddingVertical: 4 }, GROW]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -12 }}>
          <IconBtn icon="chevron-back" size={18} label="하루 앞으로" onPress={() => edit({ date: addDays(note.date, -1) })} />
          <T size={15}>{korean(note.date)}</T>
          <IconBtn icon="chevron-forward" size={18} label="하루 뒤로" onPress={() => note.date < today && edit({ date: addDays(note.date, 1) })} color={note.date < today ? t.ink : t.line} />
          <TextInput accessibilityLabel="설교자" value={note.preacher} onChangeText={(preacher) => edit({ preacher })} placeholder="설교자" placeholderTextColor={t.sub} style={[field, { flex: 1, minWidth: 0, fontSize: 16 }]} />
        </View>
        <TextInput
          accessibilityLabel="설교 내용"
          value={note.body}
          onChangeText={(body) => edit({ body })}
          placeholder={'본문과 마음에 닿은 말씀을 적으세요.\n예) 롬 8:28, 시편 23편'}
          placeholderTextColor={t.sub}
          multiline
          scrollEnabled={false}
          style={[field, { lineHeight: 28, minHeight: 190, textAlignVertical: 'top', borderTopWidth: 1, borderColor: t.line, paddingTop: 14 }, GROW]}
        />

        {refs.length > 0 && (
          <>
            <H2 style={{ marginTop: 22 }}>한 주 동안 이렇게 만납니다</H2>
            {DAYS.slice(1).map((name, i) => {
              const d = dailyFor(addDays(sun, i + 1), s.notes);
              return (
                <Pressable key={name} accessibilityRole="button" onPress={() => navigation.popTo('Tabs', toVerse(d.ref.b, d.ref.c, d.ref.v))} style={{ flexDirection: 'row', paddingVertical: 11, borderBottomWidth: 1, borderColor: t.line }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.hero, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                    <T size={14} bold color={t.onHero} maxFontSizeMultiplier={1}>{name}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size={15} bold>{label(d.ref)}</T>
                    <T size={16} numberOfLines={2} style={{ fontFamily: SERIF, lineHeight: 26 }}>{textOf(d.ref)}</T>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
