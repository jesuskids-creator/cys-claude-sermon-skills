import Ionicons from '@expo/vector-icons/Ionicons';
import { NanumMyeongjo_400Regular } from '@expo-google-fonts/nanum-myeongjo/400Regular';
import { NanumMyeongjo_700Bold } from '@expo-google-fonts/nanum-myeongjo/700Bold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { schedule } from './src/device';
import type { Root, Tabs as TabList } from './src/nav';
import Books from './src/screens/Books';
import NoteEdit from './src/screens/NoteEdit';
import Notes from './src/screens/Notes';
import Reader from './src/screens/Reader';
import Record from './src/screens/Record';
import Search from './src/screens/Search';
import Settings from './src/screens/Settings';
import Today from './src/screens/Today';
import { StoreProvider, useStore } from './src/store';
import { useTheme } from './src/theme';
import { ToastProvider, type IconName } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator<Root>();
const Tab = createBottomTabNavigator<TabList>();
const ICONS: { [K in keyof TabList]: [IconName, IconName] } = {
  오늘: ['sunny', 'sunny-outline'],
  성경: ['book', 'book-outline'],
  설교노트: ['create', 'create-outline'],
  기록: ['bookmarks', 'bookmarks-outline'],
};

function Tabs() {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: t.red,
        tabBarInactiveTintColor: t.sub,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line, height: 60 + bottom, paddingTop: 5 },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 17 },
        tabBarIcon: ({ focused, color, size }) => <Ionicons name={ICONS[route.name][focused ? 0 : 1]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="오늘" component={Today} />
      <Tab.Screen name="성경" component={Reader} />
      <Tab.Screen name="설교노트" component={Notes} />
      <Tab.Screen name="기록" component={Record} />
    </Tab.Navigator>
  );
}

function Shell() {
  const t = useTheme();
  const { s, today } = useStore();
  const [tab, setTab] = useState('오늘');
  // 말씀이나 알림 설정이 바뀌면 앞으로의 알림을 다시 짠다.
  useEffect(() => {
    const id = setTimeout(() => schedule(s, today), 1500);
    return () => clearTimeout(id);
  }, [s.notes, s.remind, s.days, today]);
  const base = t.dark ? DarkTheme : DefaultTheme;
  return (
    <ToastProvider>
      <StatusBar style={t.dark || tab === '오늘' ? 'light' : 'dark'} />
      <NavigationContainer
        documentTitle={{ enabled: false }}
        theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg, text: t.ink, border: t.line, primary: t.red } }}
        onStateChange={(st) => {
          let r = st?.routes[st.index];
          while (r?.state?.index !== undefined) r = r.state.routes[r.state.index] as typeof r;
          setTab(r?.name === 'Tabs' ? '오늘' : r?.name ?? '');
        }}
      >
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="Note" component={NoteEdit} />
          <Stack.Screen name="Settings" component={Settings} />
          <Stack.Screen name="Books" component={Books} options={{ presentation: 'modal' }} />
          <Stack.Screen name="Search" component={Search} options={{ presentation: 'modal' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </ToastProvider>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [fonts, fontError] = useFonts({ NanumMyeongjo_400Regular, NanumMyeongjo_700Bold });
  const show = ready && (fonts || !!fontError);
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  return (
    <SafeAreaProvider>
      <StoreProvider onReady={() => setReady(true)}>{show ? <Shell /> : null}</StoreProvider>
    </SafeAreaProvider>
  );
}
