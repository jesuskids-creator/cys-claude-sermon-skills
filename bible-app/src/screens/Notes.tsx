import { FlatList, Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { label } from '../refs';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Btn, Head, MAX, T } from '../ui';
import { korean, noteRefs, parse, type Note } from '../week';

type Set = ReturnType<typeof useStore>['set'];
export function newNote(set: Set, date: string): string {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  set((s) => ({ notes: [...s.notes, { id, date, title: '', preacher: '', body: '' }] }));
  return id;
}

export default function Notes() {
  const t = useTheme();
  const { s, set, today } = useStore();
  const nav = useNav();
  const list = [...s.notes].sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
  const write = () => nav.navigate('Note', { id: newNote(set, today) });
  const row = ({ item: n }: { item: Note }) => {
    const refs = noteRefs(n);
    return (
      <Pressable accessibilityRole="button" onPress={() => nav.navigate('Note', { id: n.id })} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: t.line }}>
        <T size={18} bold>{n.title || '제목 없는 노트'}</T>
        <T sub size={14} style={{ marginTop: 2 }}>
          {parse(n.date).getFullYear()}년 {korean(n.date)}{n.preacher ? ` · ${n.preacher}` : ''}
        </T>
        {refs.length > 0 && <T size={15} color={t.red} numberOfLines={1} style={{ marginTop: 6 }}>{refs.map((r) => label(r, false)).join(', ')}</T>}
      </Pressable>
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Head title="설교노트" />
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        renderItem={row}
        contentContainerStyle={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24 }}
        ListEmptyComponent={
          <View style={{ paddingTop: 12 }}>
            <T sub>예배 때 들은 말씀을 적어 두세요. “롬 8:28”처럼 장절만 써도 본문이 따라오고, 그 말씀이 월요일부터 토요일까지 하루에 하나씩 ‘오늘’ 화면에 올라옵니다.</T>
          </View>
        }
      />
      <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
        <Btn icon="add" title="새 설교노트" onPress={write} />
      </View>
    </View>
  );
}
