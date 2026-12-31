import { useState, type ReactNode } from 'react';
import { ScrollView, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { askNotify, native, share } from '../device';
import { useNav } from '../nav';
import { decode, useStore, type State } from '../store';
import { SERIF, useTheme } from '../theme';
import { Btn, H2, IconBtn, MAX, Pick, T, useToast } from '../ui';
import { todayPortion, type Scope } from '../week';

const Sec = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ marginTop: 28 }}><H2>{title}</H2>{children}</View>;

export default function Settings() {
  const t = useTheme();
  const { s, set, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const pad = useSafeAreaInsets();
  const [paste, setPaste] = useState('');
  const [found, setFound] = useState<State | null>(null);
  const portion = todayPortion(s.scope, s.perDay, s.read, today);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: pad.top + 4, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
        <IconBtn icon="chevron-back" label="뒤로" onPress={() => nav.goBack()} />
        <T size={20} bold accessibilityRole="header">설정</T>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: pad.bottom + 40 }}>
        <Sec title="글자 크기">
          <T size={s.size} style={{ fontFamily: SERIF, lineHeight: s.size * 1.8, marginBottom: 12 }}>태초에 하나님이 천지를 창조하시니라</T>
          <Pick value={s.size} options={[[16, '작게'], [19, '보통'], [23, '크게'], [28, '아주 크게'], [34, '가장 크게']]} onChange={(size) => set(() => ({ size }))} />
        </Sec>
        <Sec title="화면">
          <Pick value={s.theme} options={[['system', '기기에 맞춤'], ['light', '밝게'], ['dark', '어둡게']]} onChange={(theme) => set(() => ({ theme }))} />
        </Sec>
        <Sec title="통독">
          <Pick<Scope> value={s.scope} options={[['nt', '신약'], ['wis', '시편·잠언'], ['ot', '구약'], ['all', '성경 전체']]} onChange={(scope) => set(() => ({ scope }))} />
          <View style={{ height: 10 }} />
          <Pick value={s.perDay} options={[[1, '하루 1장'], [2, '2장'], [3, '3장'], [4, '4장'], [6, '6장'], [10, '10장']]} onChange={(perDay) => set(() => ({ perDay }))} />
          <T sub size={14} style={{ marginTop: 10 }}>{portion.left ? `남은 ${portion.left.toLocaleString()}장을 ${portion.daysLeft.toLocaleString()}일에 읽습니다. 하루를 건너뛰어도 분량이 밀리지 않습니다.` : '이 통독을 마쳤습니다.'}</T>
        </Sec>
        {native && (
          <Sec title="말씀 알림">
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <T style={{ flex: 1 }}>정한 시각에 그날의 말씀 받기</T>
              <Switch
                accessibilityLabel="말씀 알림"
                value={s.remind.on}
                trackColor={{ true: t.hero }}
                onValueChange={async (on) => {
                  if (on && !(await askNotify())) return toast('기기의 설정에서 알림을 허용해 주세요');
                  set((x) => ({ remind: { ...x.remind, on } }));
                }}
              />
            </View>
            {s.remind.on && <Pick value={s.remind.h} options={[[5, '새벽 5시'], [6, '6시'], [7, '7시'], [8, '8시'], [12, '낮 12시'], [21, '밤 9시']]} onChange={(h) => set(() => ({ remind: { on: true, h } }))} />}
          </Sec>
        )}
        <Sec title="기록 옮기기">
          <T sub size={15} style={{ marginBottom: 12 }}>기록은 이 기기에만 저장됩니다. 새 기기로 옮기려면 내보낸 글을 메모나 메일에 두었다가 아래에 붙여 넣으세요.</T>
          <Btn kind="soft" icon="share-outline" title="내 기록 내보내기" onPress={async () => toast(await share(JSON.stringify(s)))} />
          <TextInput
            accessibilityLabel="내보낸 글 붙여 넣기"
            value={paste}
            onChangeText={(x) => { setPaste(x); setFound(decode(x.trim())); }}
            placeholder="내보낸 글을 여기에 붙여 넣기"
            placeholderTextColor={t.sub}
            multiline
            autoCorrect={false}
            autoCapitalize="none"
            style={{ marginTop: 10, minHeight: 52, maxHeight: 110, borderRadius: 12, padding: 14, fontSize: 16, color: t.ink, backgroundColor: t.soft }}
          />
          {paste.trim() !== '' && !found && <T size={15} color={t.red} style={{ marginTop: 8 }}>이 앱에서 내보낸 글이 아니거나 일부가 빠졌습니다.</T>}
          {found && (
            <View style={{ marginTop: 10, gap: 10 }}>
              <T size={15}>설교노트 {found.notes.length}개, 읽은 장 {Object.keys(found.read).length}개가 들어 있습니다. 지금 이 기기의 기록은 이것으로 바뀝니다.</T>
              <Btn title="이 기록으로 바꾸기" onPress={() => { set(() => ({ ...found, remind: s.remind })); setPaste(''); setFound(null); toast('기록을 옮겼습니다'); }} />
            </View>
          )}
        </Sec>
        <Sec title="성경 본문과 개인정보">
          <T sub size={15}>『성경전서 개역한글판』 © 대한성서공회, 1961. 저작재산권 보호기간이 지난 본문을 고치지 않고 실었습니다. 대한성서공회가 만들거나 보증한 앱은 아닙니다.</T>
          <T sub size={15} style={{ marginTop: 10 }}>회원가입과 광고가 없고, 기록을 밖으로 보내거나 모으지 않습니다.</T>
          <T sub size={15} style={{ marginTop: 10 }}>글꼴: 나눔명조(네이버, SIL Open Font License 1.1)</T>
        </Sec>
      </ScrollView>
    </View>
  );
}
