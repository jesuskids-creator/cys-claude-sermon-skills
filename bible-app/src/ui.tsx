import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
// 한글이 낱말 가운데서 끊기지 않게 한다. iOS는 lineBreakStrategyIOS, 웹은 CSS로.
const KEEP = Platform.OS === 'web' ? ({ wordBreak: 'keep-all', overflowWrap: 'anywhere' } as object) : null;
/** 웹의 여러 줄 입력칸이 내용만큼 늘어나게 한다(기기에서는 원래 늘어난다). */
export const GROW = Platform.OS === 'web' ? ({ fieldSizing: 'content', outlineStyle: 'none' } as object) : null;
export const MAX = 680; // 아이패드에서 줄이 너무 길어지지 않게

export function T({ size = 16, bold, sub, color, style, ...p }: TextProps & { size?: number; bold?: boolean; sub?: boolean; color?: string }) {
  const t = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.5}
      lineBreakStrategyIOS="hangul-word"
      {...p}
      style={[KEEP, { fontSize: size, lineHeight: size * 1.45, color: color ?? (sub ? t.sub : t.ink), fontWeight: bold ? '700' : '400' }, style]}
    />
  );
}

export function Btn({ title, onPress, kind = 'solid', icon, style, disabled }: {
  title: string; onPress: () => void; kind?: 'solid' | 'soft' | 'hero'; icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const t = useTheme();
  const [bg, fg] = kind === 'solid' ? [t.ink, t.bg] : kind === 'soft' ? [t.soft, t.ink] : [t.onHero, t.dark ? '#6B0F17' : t.hero];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11, backgroundColor: bg, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={19} color={fg} />}
      <T bold color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{title}</T>
    </Pressable>
  );
}

export function IconBtn({ icon, label, onPress, color, size = 23 }: { icon: IconName; label: string; onPress: () => void; color?: string; size?: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
    >
      <Ionicons name={icon} size={size} color={color ?? t.ink} />
    </Pressable>
  );
}

/** 여럿 중 하나를 고르는 단추 줄 */
export function Pick<V extends string | number>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, name]) => (
        <Pressable
          key={v}
          accessibilityRole="radio"
          accessibilityState={{ checked: v === value }}
          onPress={() => onChange(v)}
          style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', backgroundColor: v === value ? t.ink : t.soft }}
        >
          <T size={15} bold={v === value} color={v === value ? t.bg : t.ink}>{name}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Head({ title, children }: { title: string; children?: ReactNode }) {
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 10, paddingBottom: 6, paddingLeft: 20, paddingRight: 8, flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
      <T size={27} bold accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      {children}
    </View>
  );
}

export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <T size={19} bold accessibilityRole="header" style={[{ marginBottom: 10 }, style]}>{children}</T>
);

const ToastC = createContext<(m: string | null) => void>(() => {});
export const useToast = () => useContext(ToastC);

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((m: string | null) => {
    if (!m) return;
    clearTimeout(timer.current);
    setMsg(m);
    timer.current = setTimeout(() => setMsg(null), 2200);
  }, []);
  return (
    <ToastC.Provider value={show}>
      {children}
      {msg && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: bottom + 74, alignItems: 'center' }}>
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: t.ink, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11 }}>
            <T size={15} color={t.bg}>{msg}</T>
          </View>
        </View>
      )}
    </ToastC.Provider>
  );
}
