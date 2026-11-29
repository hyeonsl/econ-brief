# EconBrief

경제·금융 연구자료와 뉴스를 하나의 Android 앱에서 읽는 **개인용, 서버리스 리더**입니다. 중앙은행·국제기구의 공개 RSS/API와 언론사의 공개 뉴스 피드를 구독하고, 공식 PDF 또는 웹페이지를 앱 내부에서 열람할 수 있습니다. AI 요약은 사용자가 직접 입력한 API 키로만 실행합니다.

**버전:** 0.2.0 · **기술:** React Native / Expo SDK 58 / TypeScript · **기본 언어:** 한국어(영어 전환 가능)

## 설치

[GitHub Releases](https://github.com/hyeonsl/econ-brief/releases)에서 최신 **EconBrief Android APK**를 받아 Android 기기에 설치하세요.

- `econbrief-standalone-universal.apk`: ARM64 및 Android 에뮬레이터(x86/x86_64)를 포함하는 독립 실행 APK. Metro 개발 서버가 필요하지 않습니다.
- 기존 설치를 업데이트할 때는 앱을 지우지 않고 APK를 설치하면 보통 설정·북마크·캐시가 보존됩니다. 단, APK 서명이 다를 경우 업데이트할 수 없습니다.
- APK 직접 설치(사이드로드)는 Android의 출처 확인 안내가 나올 수 있습니다. 이 APK는 Google Play에 게시된 앱이 아닙니다.

## 주요 기능

| 메뉴 | 기능 |
| --- | --- |
| **홈** | 선택한 기관의 최근 연구자료, 기관별 자료 유형 필터, 검색 및 기관 순서 설정 |
| **뉴스** | 국내·해외 경제/금융 뉴스, 언론사별 표시 설정 및 검색 |
| **피드** | 개인 관심 기관·자료 유형·키워드 필터, 북마크 자료 통합 보기 |
| **메뉴** | 기관 구독, AI 설정, 읽기 방식, 언어·테마·글자 크기 등 |

- **원문 읽기:** 공식 출처의 PDF를 PDF.js 기반 내장 뷰어로, HTML 문서를 WebView로 엽니다.
- **PDF 조작:** 페이지 이동, 탭/스와이프, 확대·축소, 90도 회전. 가로 모드에서는 화면 공간을 확보하기 위해 두 상단바가 자동으로 숨겨집니다. 가로 모드의 작은 휴대폰 아이콘을 누르면 세로로 돌아갑니다.
- **읽기 이력:** 자료 목록에서 열면 목록으로, '자료 읽기' 상세에서 열면 상세로 돌아갑니다.
- **AI 요약:** Read Publication 또는 PDF/웹뷰의 반짝임 아이콘에서 요청. 결과는 아래쪽 드래그 패널에 표시되고 기기에 캐시됩니다. 요약 형식 프리셋 또는 사용자 입력 형식을 지원합니다.
- **북마크:** 자료 저장과 가능한 원문 오프라인 보관을 통합합니다. 공식 원문 접근 권한 및 형식에 따라 보관 가능 여부는 달라집니다.
- **공유:** 자료 목록의 `···` 드롭다운, 상세 화면, PDF/웹뷰에서 Android 기본 공유 창으로 **자료 제목과 공식 URL**을 공유합니다. 저작권 있는 PDF 파일 자체를 공유하지는 않습니다.
- **환경설정:** 기본 Ocean Blue 테마(라이트/다크 지원), 한국어/영어, 글꼴 크기, 이미지 썸네일 등.

### 제공 기관과 뉴스

연구자료는 한국은행(BOK), 국제결제은행(BIS), 미국 연방준비제도(Fed), 유럽중앙은행(ECB), 캐나다중앙은행(BoC), 호주중앙은행(RBA), 세계은행(World Bank), 스위스중앙은행(SNB) 등을 포함합니다.

뉴스는 `src/lib/news.ts`에 정의된 공개 경제·금융 피드에서 수집합니다. 각 소스의 RSS/API 주소·제공 범위·이용 조건은 변경될 수 있으며, **무료 목록 제공이 원문 재배포 권한을 뜻하지 않습니다**. 원문은 발행사의 공식 페이지로 연결합니다.

## AI, 개인정보 및 비용

- **별도 EconBrief 서버·계정 없음.** RSS/API 조회와 저장은 기기 중심이며 일부 외부 사이트는 자체 쿠키·추적 정책을 적용할 수 있습니다.
- AI는 사용자 명시적 요청 시 **사용자 지정 OpenAI, Anthropic 또는 Gemini API**를 호출합니다. API 키는 기기의 SecureStore에 저장됩니다.
- AI 요청 시 자료의 PDF 원본 또는 웹 본문과 일부 이미지가 선택한 AI 제공업체로 전송될 수 있습니다. 토큰/파일 사용량에 따라 제공업체에 **비용이 발생할 수 있습니다**.
- 전체 원문을 자동 수집하거나 저작권·로그인·유료 구독 제한을 우회하지 않습니다. PDF, 웹페이지, 이미지 분석 결과에는 누락이나 오류가 있을 수 있습니다.
- 광고 차단과 웹 이미지 전체화면 확대 기능은 현재 포함되어 있지 않습니다.

## 개발 환경

Node.js, npm 및 Android SDK가 필요합니다.

```bash
npm ci
npx tsc --noEmit
npm test
npx expo start
```

Android 독립 실행 APK(리눅스 또는 WSL에서 Android SDK/NDK 및 JDK 준비):

```bash
npm ci
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease --no-daemon --console=plain --max-workers=2 \
  '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86,x86_64'
# 출력: android/app/build/outputs/apk/release/app-release.apk
```

설치 테스트(연결된 기기 또는 Android 에뮬레이터):

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

**서명 주의:** 재생성한 네이티브 프로젝트가 사용하는 APK 서명 키가 이전 설치본과 같아야 업데이트됩니다. 실사용 배포용으로는 전용 릴리스 서명 키를 안전하게 관리하세요. 서명 키·API 키·`.env.local`은 Git에 올리지 마세요.

## 구조

- `src/app/index.tsx` — 화면 탐색, 기관·뉴스 목록, 요약 요청·캐시
- `src/ui/original-reader.tsx` — PDF/웹뷰 UI, 방향 전환, 공유·북마크·AI 액션
- `src/lib/pdf-viewer-html.ts` — PDF.js 뷰어와 터치·페이지 이동
- `src/ui/article-row.tsx`, `src/ui/article-actions-menu.tsx` — 자료 목록과 드롭다운
- `src/lib/sources.ts`, `src/lib/news.ts` — 공개 자료·뉴스 소스
- `src/lib/storage.ts` — 로컬 설정·북마크·요약 캐시
- `src/lib/vision-ai.ts`, `src/lib/vision-source.ts` — AI 제공업체 요청과 원문/시각 자료 준비
- `tests/` — 데이터 소스, 요약, PDF, 탐색, UI 회귀 테스트

## 릴리스

버전 `v0.2.0`부터 GitHub Releases에 설치용 APK와 SHA-256 체크섬을 게시합니다. 릴리스 노트는 해당 버전의 변경점과 테스트 결과를 기록합니다.

이 프로젝트는 개인용 프로토타입입니다. 앱의 문서·기사에 대한 권리는 각 발행자에게 있습니다.
