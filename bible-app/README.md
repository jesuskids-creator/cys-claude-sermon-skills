# 한주말씀

주일 설교가 한 주의 말씀이 되는 성경 앱. iPhone·iPad용이며 같은 코드로 Android도 만들 수 있다.

설교노트에 “롬 8:28”처럼 장절을 적으면 본문이 붙고, 그 말씀이 월요일부터 토요일까지 하루에 하나씩 첫 화면에 올라온다.

## 기능

- **오늘**: 그날의 말씀, 듣기, 나누기, 한 줄 기도, 오늘 읽을 성경
- **성경**: 개역한글 66권 전체(인터넷 없이), 형광펜 4색, 책갈피, 복사, 듣기, 낱말·장절 찾기
- **설교노트**: 장절 자동 인식(요 3:16, 요한복음 3장 16절, 시편 23편, 고전 13:4~7, 엡 2:8, 10), 월~토 말씀 배치
- **기록**: 달력, 66권 읽기 진도, 기도·책갈피·형광펜 모음
- **설정**: 글자 크기 5단계, 어두운 화면, 통독 범위와 속도, 말씀 알림, 기록 옮기기

회원가입, 광고, 서버, 기록 수집이 없다.

## 실행

```bash
npm install
npx expo start      # 휴대폰의 Expo Go나 시뮬레이터로 열기
npm run check       # 타입 검사와 로직·본문 데이터 테스트
npm run e2e         # 웹 빌드를 만들어 실제로 눌러 보는 점검 (Playwright 필요)
```

## App Store에 올리기

Mac이 없어도 Expo의 클라우드 빌드(EAS)로 만들 수 있다.

1. [Apple Developer Program](https://developer.apple.com/programs/) 가입(연 99달러)
2. `app.json`의 `bundleIdentifier`를 본인 것으로 정하기. 한 번 출시하면 바꿀 수 없다
3. `npx eas-cli@latest build --platform ios --profile production`
4. `npx eas-cli@latest submit --platform ios`
5. TestFlight로 실제 기기에서 확인한 뒤 심사 제출. 등록 문안은 [STORE.md](./STORE.md)

**실제 기기에서 꼭 볼 것** (개발 환경에서는 확인하지 못했다): 한국어 음성으로 듣기, 정한 시각에 오는 알림, 공유 창, 키보드가 입력칸을 가리지 않는지, 노치 여백, 앱을 껐다 켠 뒤 기록 유지.

## 성경 본문

『성경전서 개역한글판』(대한성서공회, 1961). 대한성서공회는 저작재산권 보호기간이 지나 [저작권료 없이 쓸 수 있으나 성명표시권과 동일성유지권을 지켜야 한다](https://bskorea.or.kr/bbs/board.php?bo_table=copyright_faq&wr_id=5)고 안내한다. 그래서 출처를 앱에 적고 옛 표기(“할찌니라”)도 고치지 않았다.

- 원본: [bluesaurel/Korean-Bible-1961-KRV](https://github.com/bluesaurel/Korean-Bible-1961-KRV). `scripts/build-bible.py`로 변환
- 대조(2026-12-31): [crizin/bible-db](https://github.com/crizin/bible-db)가 모은 holybible.or.kr 본문과 31,102절 가운데 30,719절이 띄어쓰기까지 같고, 한글 글자가 다른 절은 35절이었다. 이 가운데 33절은 같은 저장소의 대한성서공회 수집본에서 우리 본문의 글자를 확인했다. 나머지 시편 92:2-3은 수집본에 92편이 빠져 있어 확인하지 못했다(1-3절이 합쳐 번역된 곳)
- 여러 절이 합쳐 번역된 21절은 앞 절에 묶어 “1-3”처럼 보여 준다
- 개역개정·새번역은 저작권이 있어 넣지 않았다. 대한성서공회의 허락이 필요하다

글꼴은 나눔명조(SIL Open Font License 1.1)다.
