import type { NavigatorScreenParams } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type Tabs = { 오늘: undefined; 성경: { b: number; c: number; v?: number; at?: number } | undefined; 설교노트: undefined; 기록: undefined };
export type Root = {
  Tabs: NavigatorScreenParams<Tabs> | undefined;
  Books: { b: number };
  Search: undefined;
  Note: { id: string };
  Settings: undefined;
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Root>>();
/** 같은 절을 다시 눌러도 이동하도록 at을 붙인다. */
export const toVerse = (b: number, c: number, v?: number) => ({ screen: '성경' as const, params: { b, c, v, at: Date.now() } });
