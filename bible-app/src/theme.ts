import { useColorScheme } from 'react-native';
import { useStore } from './store';

// 성경책의 붉은 책배(책장 옆면)에서 가져온 색.
const light = {
  dark: false, bg: '#FFFFFF', soft: '#F3F3F5', line: '#E2E2E7', ink: '#17171B', sub: '#61616B',
  red: '#A8141F', hero: '#A8141F', onHero: '#FFFFFF', heroSub: '#FFD9D6', heroLine: '#C44A50',
  hl: ['#FFE58A', '#BFE8C6', '#BBDCFB', '#F9C6D3'],
};
const dark: typeof light = {
  dark: true, bg: '#121215', soft: '#1E1E23', line: '#303038', ink: '#F0F0F3', sub: '#A3A3AF',
  red: '#FF8A85', hero: '#6B0F17', onHero: '#FFFFFF', heroSub: '#F3BDBA', heroLine: '#93343A',
  hl: ['#5E4F12', '#1F5130', '#1D4668', '#672F42'],
};
export type Theme = typeof light;
export const HL_NAMES = ['노랑', '초록', '파랑', '분홍'];

export function useTheme(): Theme {
  const sys = useColorScheme();
  const { s } = useStore();
  return (s.theme === 'system' ? sys === 'dark' : s.theme === 'dark') ? dark : light;
}

export const SERIF = 'NanumMyeongjo_400Regular';
export const SERIF_B = 'NanumMyeongjo_700Bold';
