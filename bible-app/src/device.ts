import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import * as Speech from 'expo-speech';
import { Platform, Share } from 'react-native';
import { textOf } from './bible';
import { label, type Ref } from './refs';
import type { State } from './store';
import { addDays, dailyFor, parse } from './week';

export const native = Platform.OS !== 'web';
export const tick = () => { if (native) Haptics.selectionAsync().catch(() => {}); };
export const thud = () => { if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

export const quote = (r: Ref) => `${textOf(r)}\n(${label(r)}, 개역한글)`;

export async function copy(text: string): Promise<string> {
  const ok = await Clipboard.setStringAsync(text).catch(() => false);
  return ok ? '복사했습니다' : '복사하지 못했습니다';
}

/** 공유 창을 연다. 웹에서는 복사로 대신하고, 화면에 띄울 말을 돌려준다. */
export async function share(text: string): Promise<string | null> {
  if (!native) return copy(text);
  try {
    await Share.share({ message: text });
    return null;
  } catch {
    return '공유 창을 열지 못했습니다';
  }
}

let run = 0;
/** 절을 차례로 읽는다. onAt에는 읽고 있는 순서가, 끝나면 null이 온다. */
export async function speak(texts: string[], onAt: (i: number | null) => void) {
  const me = ++run;
  await Speech.stop();
  if (me !== run) return;
  texts.forEach((t, i) =>
    Speech.speak(t, {
      language: 'ko-KR',
      rate: 0.92,
      useApplicationAudioSession: false,
      onStart: () => { if (me === run) onAt(i); },
      onDone: () => { if (me === run && i === texts.length - 1) onAt(null); },
      onError: () => { if (me === run) onAt(null); },
    }),
  );
}
export function hush() {
  run++;
  Speech.stop();
}

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function askNotify(): Promise<boolean> {
  if (!native) return false;
  const now = await Notifications.getPermissionsAsync();
  return now.granted || (await Notifications.requestPermissionsAsync()).granted;
}

let plan = Promise.resolve();
/** 앞으로 14일 치 알림을 그날의 말씀으로 다시 짠다. 14일 동안 열지 않으면 알림도 멈춘다. */
export function schedule(s: State, today: string) {
  if (!native) return;
  plan = plan
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!s.remind.on) return;
      for (let i = 0; i < 14; i++) {
        const day = addDays(today, i);
        const date = parse(day);
        date.setHours(s.remind.h, 0, 0, 0);
        if (date.getTime() <= Date.now() || s.days[day]?.done) continue;
        const { ref } = dailyFor(day, s.notes);
        await Notifications.scheduleNotificationAsync({
          content: { title: label(ref), body: textOf(ref) },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
        });
      }
    })
    .catch((e) => console.warn('알림을 예약하지 못했습니다', e));
}
