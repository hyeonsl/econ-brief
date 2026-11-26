# EconBrief — 경제연구기관 통합 리더

Android 우선 React Native + Expo SDK 58 + TypeScript 기반 프로토타입입니다. 앱 전용 서버 없이 기관 공식 RSS 및 World Bank Documents & Reports API v3를 조회하며, 구독·북마크·AI 요약은 기기에 저장합니다.

## Reuters UI 벤치마킹 (2026-11-22)

사용자가 제공한 Reuters Android 앱 스크린샷의 **정보 구조 및 인터랙션**을 참고하되 Reuters 로고·사진·코드·상표는 사용하지 않았습니다.

- **홈**: 브랜드·검색, Today 및 기관별 가로 탭, 기관 탭 편집 + (구분선 없음), 자료 유형 다중 선택 칩(0개 또는 전체 선택 시 모든 자료 표시), 최신순 목록. All 칩과 중복 기관명·자료건수·갱신 버튼 행은 없음
- **+ 기관 탭 편집**: Reuters 스타일 하단 시트, Today 고정, 기관 추가·제거, 왼쪽 핸들 실제 드래그 순서 변경, 기본값 복원, 완료
- **피드**: 피드(선택 기관·자료 유형·키워드 다중 선택 필터) / 저장(북마크)만 유지. Following은 제거. 키워드 칩은 0개 또는 모두 선택 시 전체 구독 자료를 표시. 필터 칩은 자료 목록 위에 투명 배경으로 배치하여 뒤의 텍스트가 비쳐 보이도록 처리
- **피드 설정**: 기관·자료 유형, 키워드, OpenAI·Anthropic·Gemini 개인 API 키 및 업체별 모델, 요약 언어·형식. 세 업체 API 키는 SecureStore에 분리 저장하며 선택한 업체 API만 직접 호출
- **메뉴**: 관심 주제, 기관 바로가기, 구독 및 AI 설정, 환경설정
- **환경설정**: 한국어·English 언어 전환, **자료 터치 시 초록 먼저/원문 먼저 보기**, Light / System / Dark, 8가지 전체 컬러 테마, 초록 표시 및 글자 크기, 오프라인 저장 범위 안내. 이미지 숨기기 설정은 제거했습니다.
- **자료**: 환경설정의 기본 읽기 화면에 따라 초록·AI 요약 또는 공식 원문을 먼저 표시합니다(기본값: 원문). PDF가 제공되면 앱 내 PDF.js로, 그 외에는 공식 WebView로 볼 수 있습니다. 초록 아래 **별도 원문 다운로드 버튼은 제거**하고 북마크 동작에 원문 자동 저장을 통합했습니다. 기존 북마크·PDF 오프라인 열람·RSS 문단 보존·검색·필터링은 유지합니다.

기본 UI 언어는 한국어이며 설정에서 English로 전환할 수 있습니다(원문 제목과 초록은 번역하지 않습니다). 기본 테마는 다크+오렌지이며 사용자 설정으로 8가지 저채도 파스텔 색상 팔레트와 Light/System/Dark를 조합할 수 있습니다. 라이트 배경은 오프화이트, 다크 배경은 미세한 색조의 차콜이며 색상 테마는 강조 요소·버튼·칩에 은은하게 반영됩니다. 홈·피드에서 목록을 아래로 스크롤하면 최상단 제목 영역만 접히며, 기관·자료 유형·피드 필터 탭은 상단에 고정됩니다. 위로 스크롤하면 제목이 다시 펼쳐집니다. 선택바와 하단 메뉴바의 수평 구분선은 표시하지 않습니다. 목록 위에서 좌우로 스와이프하면 홈 기관 탭, 뉴스 탭, 피드·저장 탭을 변경할 수 있습니다.

## 2026-11-26 개선

- **스와이프 탭 이동**: 홈·뉴스·피드의 JS `PanResponder`(80px 이상, 세로 대비 1.3배 조건)를 네이티브 페이징 스크롤(`src/ui/swipe-pager.tsx`)로 교체했습니다. 손가락을 따라 옆 탭 목록이 함께 움직이고, 세로 스크롤·행 터치·당겨서 새로고침과 충돌하지 않습니다. 선택된 탭 이름은 스와이프에 맞춰 탭 줄 안에서 자동으로 보이게 스크롤됩니다. 가로로 스크롤되는 필터 칩은 페이지 밖(목록 위)에 겹쳐 두어 페이지 스와이프와 다투지 않습니다.
- **저장 통합**: 뉴스의 `저장` 탭을 없애고, 뉴스에서 북마크한 기사도 **피드 > 저장**에 연구자료와 함께 최신순으로 표시합니다(`savedArticles`). 구독을 해제한 뉴스사 기사도 북마크는 유지되며, 오래된 연구자료 북마크도 최근 1500건 밖으로 밀려나지 않습니다.
- **웹페이지 글자 크기**: 공식 웹사이트 원문 화면 위쪽에 `가− / 100% / 가+` 버튼을 추가했습니다(70~200%, 10% 단위, %를 누르면 기본값). Android WebView `textZoom`으로 레이아웃은 유지한 채 글자만 키우며, 저장된 웹페이지 텍스트에도 같은 배율을 적용합니다. 값은 저장되고 환경설정의 `웹페이지 글자 크기`에서도 바꿀 수 있습니다.
- **최적화**
  - 목록 행 `React.memo` + 앱 전체에서 변하지 않는 행 콜백, 북마크 조회 `Set`, 탭별 목록을 미리 계산 → AI 진행 상태·헤더 접힘 등이 바뀌어도 목록이 다시 그려지지 않음
  - 원문·초록 화면을 목록 위에 겹쳐 열어, 뒤로 가면 목록을 다시 만들지 않고 스크롤 위치도 유지
  - 썸네일을 `expo-image`(메모리+디스크 캐시, 행 재사용 키)로 교체
  - PDF.js(약 1.4MB 소스)를 앱 시작 시가 아니라 첫 PDF를 열 때 불러오고, 이스케이프한 스크립트를 재사용
  - 시작 시 로컬 데이터 읽기를 병렬화하고, 최근 10분 안에 동기화했다면 실행할 때마다 모든 RSS를 다시 받지 않음(당겨서 새로고침은 항상 동기화)
  - SQLite 일괄 저장에 준비된 문(prepared statement) 사용, `items(date)` 인덱스 추가
  - 스크롤 중 헤더 접힘 상태가 실제로 바뀔 때만 React 상태 갱신, 중첩 Text의 불필요한 Context Provider 제거

## 기관

| 기관 | RSS/출간물 유형 |
|---|---|
| 한국은행 (BOK) | BOK 이슈노트, 경제전망, BOK 경제연구 |
| BIS | BIS·FSI Publications (RSS 1.0/RDF) |
| 미국 연준 (Fed) | FEDS, IFDP, FEDS Notes |
| ECB | Working Papers, Research Bulletin |
| 캐나다 중앙은행 (BoC) | Staff Working Papers, Staff Analytical Notes, Staff Discussion Papers, Monetary Policy Report |
| 호주 중앙은행 (RBA) | Research Discussion Papers, Bulletin, Financial Stability Review, Statement on Monetary Policy |
| 스위스 중앙은행 (SNB) | Working Papers, Research Reports, Quarterly Bulletin |
| 세계은행 (World Bank) | Policy Research Working Papers, Country Economic Memoranda, World Development Reports — 공식 Documents & Reports API v3 (JSON) |

공통 수집·정규화 코드는 `src/lib/sources.ts`, 로컬 SQLite/SecureStore는 `src/lib/storage.ts`에 있습니다. World Bank는 기관 추가 `+` 또는 피드 기관 설정에서 선택할 수 있고, 기관/자료 유형 변경 후 목록은 자동 갱신됩니다. 공개 연구자료만 유형별로 필터링하며 일반 행정·계약 문서는 포함하지 않습니다. World Bank API 검색 시에는 최신 자료 30건씩 가져오며(채널별), API 가용성과 제공 범위는 기관 정책을 따릅니다.

## 원문 저장 및 앱 내 열람

- **원문 열람 및 저장:** 원문 먼저 보기에서는 공식 RSS/API/원문 페이지의 PDF 링크를 우선 확인해 앱 내 PDF.js 뷰어에서 엽니다. 별도 다운로드 버튼은 없으며 북마크 시 원문을 자동 저장합니다. PDF를 열 때 필요한 사본은 로컬에 캐싱될 수 있습니다. PDF 헤더 확인, 최대 60MB 제한, 공간 부족·타임아웃·중복 요청 처리를 유지합니다. World Bank의 공식 PDF 최종 다운로드 호스트는 `documents1.worldbank.org`입니다.
- **PDF가 없는 경우:** 공식 웹페이지에서 접근 가능한 공개 본문을 **안전한 텍스트 추출본**으로 저장합니다. 사이트가 막거나 본문 추출이 안 되면 원문은 온라인 WebView로만 열 수 있습니다. HTML 디자인·이미지·동적 요소는 오프라인 복제하지 않습니다.
- **앱 내 뷰어:** 저장된 PDF는 PDF.js + WebView로 페이지 이동/확대/축소를 제공하며, 파일의 필요한 데이터 구간을 Expo FileSystem에서 로드합니다. 원문 웹 텍스트는 React Native 읽기 화면으로 보여줍니다.
- **북마크 자동 저장:** 홈/피드/초록/원문에서 새로 북마크하면 공개 원문 PDF 또는 접근 가능한 웹페이지 텍스트를 자동 저장합니다. 실패해도 북마크는 그대로 남고 오류를 안내합니다. 오프라인 텍스트만 확보된 뒤 PDF 링크가 새로 확인되면 PDF로 업그레이드합니다. 북마크를 해제해도 기존 저장 파일을 임의로 삭제하지 않습니다.
- **제한:** 원문 접근이 제한되거나 저작권상 재배포가 허용되지 않는 파일은 접근 권한을 우회하지 않습니다. 저장은 개인 열람용이며 앱 밖으로 파일을 재배포하지 않습니다. 앱 삭제 시 데이터는 삭제될 수 있습니다. 스캔·이미지 PDF의 OCR은 지원하지 않습니다.
- **구현 파일:** `src/lib/offline-originals.ts`, `src/lib/document-links.ts`, `src/lib/pdf-viewer-html.ts`, `src/ui/original-reader.tsx`; PDF.js 번들 생성은 `scripts/build-pdf-assets.cjs`.

## 공식 원문·시각자료 기반 AI 요약 (2026-11-23)

- 사용자가 **AI 요약 생성** 버튼을 누르면 공식 원문을 확인합니다. **PDF는 원본 파일을 OpenAI Responses/Anthropic Messages/Gemini GenerateContent의 문서·시각 입력으로 직접 전달**합니다. PDF 페이지의 그래프·표·수식은 사용 모델의 시각 이해 기능으로 함께 처리됩니다. **웹페이지는 텍스트와 관련 PNG/JPEG/WebP 그래프 이미지를 함께 전달**합니다. RSS 초록을 전문처럼 대신 전달하지 않습니다.
- API 요약 이전에 **원문 텍스트 미리보기 (AI 전송 없음)** 버튼으로 추출된 내용·분량과 PDF 페이지 수를 확인할 수 있습니다. 실제 Android 에뮬레이터에서 Fed 웹페이지 **15,486자**, 한국은행 이슈노트 **30/30페이지, 39,958자** 추출을 검증했습니다. 이 미리보기는 개인 API 키 없이 작동합니다.
- 멀티모달 PDF는 12MB 이하에서 기기 로컬 파일을 Base64로 전달합니다. 더 큰 파일은 OpenAI·Anthropic에 공개 HTTPS PDF URL을 전달할 수 있으나 **Gemini 또는 45MB 초과 PDF는 텍스트 기반 대체 경로**로 전환하고 시각자료 미분석을 분명하게 표시합니다. 모델별 실제 파일·페이지 제한이 적용되며 해당 요청이 실패하면 사용자가 오류를 확인할 수 있습니다. 웹페이지 이미지는 최대 4개, 개별 3MB·합계 8MB 제한입니다. SVG·동적 `<canvas>` 차트·접근 불가 이미지의 누락 가능성을 표시합니다. 긴 웹 본문은 구간별 분석 후 이미지와 합쳐 최종 요약합니다.
- AI 호출은 기존 OpenAI·Anthropic·Gemini의 사용자 API 키와 모델을 사용합니다. 사용자가 요청할 때만 **PDF 원본 또는 웹페이지 텍스트·선별된 이미지**를 AI 업체에 직접 전송합니다. 그래프·PDF 시각 처리에는 추가 토큰/비용이 발생할 수 있습니다. 실제 유료 AI 호출은 개인 키 없이 수행하지 않았으며, 각 API의 멀티모달 요청 구조와 모의 응답을 테스트했습니다.
- 결과는 시각자료 처리 방식·PDF 크기 또는 웹 이미지 수와 누락 가능성을 함께 표시하고, 기존 텍스트 전용/초록 기반 요약과 구분하여 `visual-v2` 캐시로 로컬 SQLite에 저장합니다. PDF 시각 이해가 가능한 모델은 스캔 문서도 처리할 수 있지만, OCR 정확도를 보장하지 않습니다. 접근 제한과 페이월을 우회하지 않습니다.
- 구현: `src/lib/vision-ai.ts`(3개 업체의 문서·이미지 요청), `src/lib/vision-source.ts`(원문 파일/이미지 준비), `src/lib/web-figures.ts`(시각자료 발견), `src/lib/fulltext-summary.ts`(텍스트 대체), `src/app/index.tsx`(AI 요약 흐름), `src/lib/pdf-text-html.ts`(미리보기 및 텍스트 대체).

## 개발

```powershell
npm install
npx tsc --noEmit
npm test
npm run test:feeds
npm run test:institutions
npm run test:worldbank
npx expo export --platform android
```

### Windows Android 빌드

원본 프로젝트는 `C:\Users\gumtr\Workspace\Projects\.agent\econbrief`에 보관합니다. Windows CMake 경로 문제 때문에 네이티브 빌드는 짧은 임시 경로 `C:\eb`에서 수행했습니다. **2026-11-22 새 Expo FileSystem·WebView 모듈이 포함된 Android x86_64 Debug APK 빌드·설치가 성공**했고, 실제 BOK PDF 다운로드/오프라인 30페이지 열람 및 다른 자료의 북마크 자동 다운로드까지 테스트했습니다. 독립 실행형 릴리스 APK는 Windows Ninja의 긴 경로 제한으로 아직 생성하지 못했습니다.

- `econbrief-debug.apk`: 이전 Android 개발용 APK로 Metro 서버가 필요합니다.
- `econbrief-standalone-arm64.apk`: ARM64 전용 독립 실행 Release APK(약 40.1MB). 실제 휴대폰 내부 설치 테스트는 아직 별도로 수행하지 않았습니다.
- `econbrief-standalone-universal.apk`: ARM64+x86_64 독립 실행 Release APK(약 67.1MB). Android `freesia_test` 에뮬레이터에 `adb install -r`로 기존 데이터 유지 설치한 뒤, **Metro/ADB reverse 없이** 홈·자료 읽기·AI 설정 UI를 확인했습니다. 내부 테스트용 Android Debug 인증서로 서명했습니다. Google Play용 프로덕션 키가 아닙니다.
- **빌드 우회책:** 임시 `C:\eb\android\app\build.gradle`의 `defaultConfig`에 `externalNativeBuild { cmake { arguments '-DCMAKE_OBJECT_PATH_MAX=160' } }`를 추가하고 `-PreactNativeArchitectures=x86_64` 옵션으로 `:app:assembleDebug` 실행하면 성공했습니다. 설정은 임시 빌드 폴더용이며 자동으로 원본 소스에 반영되지 않습니다.
- **독립 실행 Release APK 생성(2026-11-23):** WSL2 Ubuntu의 Linux JDK17·Android SDK/NDK/CMake 환경에서 `:app:assembleRelease -PreactNativeArchitectures=arm64-v8a`가 **BUILD SUCCESSFUL**로 끝났습니다. `econbrief-standalone-arm64.apk`(40,062,334바이트)는 Metro 없이 실행되는 ARM64 Android 앱이며 APK v2 서명을 검증했습니다. **Android Debug 인증서로 서명된 내부 테스트용 APK**로 Google Play 배포용 프로덕션 키를 사용하지 않았습니다. Windows에서 기존 개발용 APK와 서명이 다르면 덮어쓰지 못할 수 있으니 앱 데이터 백업 없이 삭제하지 마세요. 재빌드 스크립트는 `scripts/build-linux-apk.sh`을 참조하세요.

## 데이터/보안/기능 범위

- 기관 RSS에서 수집 가능한 범위만 통합합니다. 기관의 모든 역사적 자료나 무료 전문을 보장하지 않습니다.
- 앱 전용 서버, 회원가입, 사용자 API 키 서버 저장은 없습니다.
- AI 요약은 사용자의 명시적 요청에 따라 공개 PDF 원본 또는 웹페이지 본문·그래프 이미지(선별·크기 제한)를 OpenAI, Anthropic 또는 Gemini API로 직접 보냅니다. 업체별 개인 키는 SecureStore에 저장하며 모델 가용성·이용료는 사용자 계정의 조건을 따릅니다. PDF가 API 입력 제한에 걸리면 텍스트 대체 결과에 시각자료 미분석을 표시합니다. 개인 키가 없어 유료 실제 API 추론은 검증하지 않았습니다.
- 공개 원문 PDF와 접근 가능한 웹페이지 텍스트를 오프라인으로 저장하고 읽을 수 있습니다. 지원 AI 모델은 PDF 내 그래프·표·수식을 원문 기반으로 분석하며 웹의 PNG/JPEG/WebP 시각자료를 함께 입력받습니다. SVG·동적 차트·접근 제한 이미지는 현재 완전한 시각 분석을 보장하지 못합니다. 로그인·유료 원문 접근·원문 전체 검색·자동 동기화는 지원하지 않습니다.
- 저장된 제목/초록/북마크/AI 요약과 다운로드한 PDF/웹페이지 텍스트는 오프라인 열람할 수 있습니다. 원문 사이트의 온라인 WebView는 인터넷이 필요합니다.
- 앱 종료 중 항상 동작하는 백그라운드 데이터 수집, 실시간 푸시, 계정 동기화는 지원하지 않습니다.
- 각 기관과 출간물의 저작권/이용조건이 적용됩니다. 이미지는 피드에서 직접 제공한 URL이 존재하는 경우에만 표시합니다.

## Android QA

2026-11-22, Android 에뮬레이터 `freesia_test`에서 확인:

- 공개 RSS 대표 채널(BOK/BIS/Fed/ECB) 5/5 정상 응답
- 홈 통합자료 334건, 키워드 맞춤피드 66건 표시
- 홈/피드/메뉴 및 피드 설정 화면 렌더링
- 기관 드래그 순서 변경: BIS를 이동해 `BOK → Fed → ECB → BIS` 반영
- Light / Dark 전환 및 앱 네이티브 `userInterfaceStyle: automatic` 재빌드 후 System 테마의 시스템 다크/라이트 동기화까지 실제 에뮬레이터 확인
- TypeScript 타입 검사 및 Android JavaScript 번들 성공

2026-11-22 추가 UX QA: BIS RDF의 중복 제목 배열 파서 수정 및 최근 공식 자료 20건 검증, 전 목록 카드 초록 표시, 기사 터치와 충돌하지 않는 PanResponder 가로 스와이프(Home Today→BOK, Feed→Following→Saved), 홈/피드 상단 접기·펼치기, 8컬러 테마(오션 블루 Light/Dark) 적용을 에뮬레이터에서 확인했습니다. `npm test` 자동 테스트 4개와 `npm run test:feeds`, TypeScript, Android JS export를 통과했습니다. 자세한 사항은 `docs/UX_REFINEMENT_QA.md`를 참조하세요. QA 캡처 파일은 프로젝트 폴더의 `qa-*.png` 및 `reuters-*-qa.png`에 있습니다 (Git에는 포함하지 않음).
