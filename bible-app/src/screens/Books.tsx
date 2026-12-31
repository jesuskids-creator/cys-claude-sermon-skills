import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toVerse, type Root } from '../nav';
import { BOOKS } from '../refs';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { IconBtn, MAX, Pick, T } from '../ui';

export default function Books({ route, navigation }: NativeStackScreenProps<Root, 'Books'>) {
  const t = useTheme();
  const { s } = useStore();
  const pad = useSafeAreaInsets();
  const [b, setB] = useState(route.params.b);
  const [side, setSide] = useState<'ot' | 'nt'>(b < 40 ? 'ot' : 'nt');
  const from = side === 'ot' ? 0 : 39;
  const list = BOOKS.slice(from, side === 'ot' ? 39 : 66);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 14 }}>
      <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Pick value={side} options={[['ot', '구약'], ['nt', '신약']]} onChange={(x) => { setSide(x); setB(x === 'ot' ? 1 : 40); scroll.current?.scrollTo({ y: 0, animated: false }); }} />
        </View>
        <IconBtn icon="close" label="닫기" onPress={() => navigation.goBack()} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: pad.bottom + 24, width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
        {list.map((bk, i) => {
          const n = from + i + 1;
          const on = n === b;
          return (
            <View key={bk.name} onLayout={(e) => { if (n === route.params.b) scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 60), animated: false }); }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setB(on ? 0 : n)} style={{ minHeight: 50, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' }}>
                <T size={18} bold={on} style={{ flex: 1 }}>{bk.name}</T>
                <T sub size={14}>{bk.verses.length}{n === 19 ? '편' : '장'}</T>
              </Pressable>
              {on && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingBottom: 12 }}>
                  {bk.verses.map((_, c) => (
                    <View key={c} style={{ width: '16.66%', padding: 4 }}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${bk.name} ${c + 1}${n === 19 ? '편' : '장'}${s.read[`${n}:${c + 1}`] ? ', 읽음' : ''}`}
                        onPress={() => navigation.popTo('Tabs', toVerse(n, c + 1))}
                        style={{ height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: s.read[`${n}:${c + 1}`] ? t.hero : t.soft }}
                      >
                        <T maxFontSizeMultiplier={1.2} color={s.read[`${n}:${c + 1}`] ? t.onHero : t.ink}>{c + 1}</T>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
