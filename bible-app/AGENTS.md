# 한주말씀 (Expo SDK 58)

- 화면 이동은 React Navigation을 쓴다(`App.tsx`). 웹 미리보기가 하위 경로에 놓여도 열리도록 URL과 화면을 잇지 않았다. Expo Router로 바꾸지 않는다.
- `ios/`, `android/`는 저장소에 두지 않는다. 네이티브 설정은 `app.json`에서만 바꾼다.
- `src/data/`는 `scripts/build-bible.py`가 만든다. 성경 본문을 손으로 고치지 않는다(동일성유지권).
- `src/refs.ts`, `src/week.ts`는 React Native를 불러오지 않는다. Node로 바로 테스트한다.
- 저장 구조(`src/store.tsx`의 `State`)를 바꾸면 이미 쓰는 사람의 기록이 열리는지 확인한다.
- 마치기 전에 `npm run check`와 `npm run e2e`를 돌린다.
