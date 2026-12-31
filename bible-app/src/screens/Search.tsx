import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { search, textOf } from '../bible';
import { toVerse, type Root } from '../nav';
import { BOOKS, label, parseQuery } from '../refs';
import { useStore } from '../store';
import { SERIF, SERIF_B, useTheme } from '../theme';
import { IconBtn, MAX, Pick, T } from '../ui';

const RANGE = { all: [1, 66], ot: [1, 39], nt: [40, 66] } as const;
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function Search({ navigation }: NativeStackScreenProps<Root, 'Search'>) {
  const t = useTheme();
  const { s } = useStore();
  const [q, setQ] = useState('');
  const [side, setSide] = useState<keyof typeof RANGE>('all');
  const dq = useDeferredValue(q.trim());
  const jump = useMemo(() => parseQuery(dq), [dq]);
  // 한 글자는 결과가 너무 많아 두 글자부터 찾는다.
  const res = useMemo(() => (dq.replace(/\s/g, '').length > 1 ? search(dq, ...RANGE[side]) : { total: 0, hits: [] }), [dq, side]);
  const words = dq.split(/\s+/).filter(Boolean);
  const split = words.length ? new RegExp(`(${words.map(esc).join('|')})`) : null;
  const go = (b: number, c: number, v?: number) => navigation.popTo('Tabs', toVerse(b, c, v));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingTop: 14, paddingHorizontal: 20, gap: 12, paddingBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -12 }}>
          <TextInput
            autoFocus
            accessibilityLabel="성경 찾기"
            value={q}
            onChangeText={setQ}
            placeholder="낱말이나 장절 (예: 수고하고, 요 3:16)"
            placeholderTextColor={t.sub}
            returnKeyType="search"
            autoCorrect={false}
            onSubmitEditing={() => jump && go(jump.b, jump.c, jump.v)}
            style={{ flex: 1, height: 48, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: t.ink, backgroundColor: t.soft }}
          />
          <IconBtn icon="close" label="닫기" onPress={() => navigation.goBack()} />
        </View>
        <Pick value={side} options={[['all', '전체'], ['ot', '구약'], ['nt', '신약']]} onChange={setSide} />
      </View>
      <FlatList
        data={res.hits}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        keyExtractor={(h) => `${h.b}:${h.c}:${h.v}`}
        contentContainerStyle={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 40 }}
        ListHeaderComponent={
          <>
            {jump && (
              <Pressable accessibilityRole="button" onPress={() => go(jump.b, jump.c, jump.v)} style={{ backgroundColor: t.hero, borderRadius: 12, padding: 16, marginBottom: 14 }}>
                <T bold color={t.onHero}>{label(jump)} 펴기</T>
                <T color={t.onHero} numberOfLines={3} style={{ fontFamily: SERIF, marginTop: 4 }}>{textOf(jump)}</T>
              </Pressable>
            )}
            {res.total > 0 && <T sub size={14}>{res.total.toLocaleString()}절{res.total > res.hits.length ? ` 가운데 앞의 ${res.hits.length}절` : ''}</T>}
            {dq.length > 1 && !jump && res.total === 0 && <T sub>“{dq}”이 들어 있는 절이 없습니다. 개역한글은 옛 표기(“할찌니라”)를 쓰니 낱말의 앞부분만 넣어 보세요.</T>}
          </>
        }
        renderItem={({ item: h }) => (
          <Pressable accessibilityRole="button" onPress={() => go(h.b, h.c, h.v)} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: t.line }}>
            <T size={14} bold color={t.red}>{BOOKS[h.b - 1].name} {h.c}:{h.v}</T>
            <T size={Math.min(s.size, 22)} style={{ fontFamily: SERIF, lineHeight: Math.min(s.size, 22) * 1.65, marginTop: 3 }}>
              {split ? h.text.split(split).map((x, i) => (i % 2 ? <T key={i} size={Math.min(s.size, 22)} color={t.red} style={{ fontFamily: SERIF_B, fontWeight: undefined }}>{x}</T> : x)) : h.text}
            </T>
          </Pressable>
        )}
      />
    </View>
  );
}
