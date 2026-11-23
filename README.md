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

기본 UI 언어는 한국어이며 설정에서 English로 전환할 수 있습니다(원문 제목과 초록은 번역하지 않습니다). 기본 테마는 다크+오렌지이며 사용자 설정으로 8가지 저채도 파스텔 색상 팔레트와 Light/System/Dark를 조합할 수 있습니다. 라이트 배경은 오프화이트, 다크 배경은 미세한 색조의 차콜이며 색상 테마는 강조 요소·버튼·칩에 은은하게 반영됩니다. 홈·피드에서 목록을 아래로 스크롤하면 최상단 제목 영역만 접히며, 기관·자료 유형·피드 필터 탭은 상단에 고정됩니다. 위로 스크롤하면 제목이 다시 펼쳐집니다. 선택바와 하단 메뉴바의 수평 구분선은 표시하지 않습니다. 목록 위에서 좌우로 스와이프하면 홈 기관 탭 또는 피드·저장 탭을 변경할 수 있습니다.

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

## 공식 원문 기반 AI 요약 (2026-11-23)

- 사용자가 **AI 요약 생성** 버튼을 누르면 다운로드·저장된 공식 원문을 우선 확인합니다. PDF는 앱 내 PDF.js `getTextContent`로 페이지별 텍스트를 추출하고, 웹페이지는 공개 HTML의 본문 텍스트를 추출합니다. RSS 초록은 원문이 없을 때 전문인 척 대신 사용하지 않습니다.
- API 요약 이전에 **원문 텍스트 미리보기 (AI 전송 없음)** 버튼으로 추출된 내용·분량과 PDF 페이지 수를 확인할 수 있습니다. 실제 Android 에뮬레이터에서 Fed 웹페이지 **15,486자**, 한국은행 이슈노트 **30/30페이지, 39,958자** 추출을 검증했습니다. 이 미리보기는 개인 API 키 없이 작동합니다.
- 긴 원문은 구간별로 분리해 순차 요약한 뒤 결과를 종합합니다. 읽지 못한 페이지, 초과 글자 수, 본문 추출 실패는 명확히 구분합니다. 무제한 본문 분석은 지원하지 않습니다. PDF 페이지는 최대 240페이지·20만 자까지 추출하고, AI 분석 입력은 최대 11구간×13,500자(약 14만 8,500자)입니다. 초과 부분은 **부분 분석**으로 표시합니다.
- AI 호출은 기존 OpenAI·Anthropic·Gemini의 사용자 API 키와 모델을 사용합니다. **원문 텍스트는 사용자가 요약 버튼을 눌렀을 때 선택한 업체에 직접 전송**됩니다. 분할 분석에는 여러 번 API 요청이 들어가 추가 비용이 발생할 수 있습니다. 사용자 API 키로 실제 유료 추론을 실행하지 않았으며, 모의 AI 함수로 분할·요약·취소를 검증했습니다.
- 결과에는 분석한 문서 종류·페이지 범위·텍스트 글자 수·부분 분석 여부를 표시하고, 기존 RSS 초록 요약 캐시와 구분해 모델/언어/형식별로 기기 로컬 SQLite에 저장합니다. 스캔 PDF·차단된 페이지는 추출 실패를 안내하며 OCR이나 페이월 우회는 제공하지 않습니다.
- 구현: `src/lib/pdf-text-html.ts`, `src/ui/pdf-text-extractor.tsx`, `src/lib/fulltext-summary.ts`, `src/app/index.tsx`.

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

- `econbrief-debug.apk`: **새 원문 다운로드/뷰어 네이티브 모듈을 포함하여 재빌드한 최신 90.9 MB Debug APK**. Android x86_64 에뮬레이터에서 설치·검증했고, JavaScript는 Metro 개발 서버가 필요합니다. ARM 휴대폰용 독립 실행 APK를 대신하지 않습니다.
- **빌드 우회책:** 임시 `C:\eb\android\app\build.gradle`의 `defaultConfig`에 `externalNativeBuild { cmake { arguments '-DCMAKE_OBJECT_PATH_MAX=160' } }`를 추가하고 `-PreactNativeArchitectures=x86_64` 옵션으로 `:app:assembleDebug` 실행하면 성공했습니다. 설정은 임시 빌드 폴더용이며 자동으로 원본 소스에 반영되지 않습니다.
- **독립 실행 Release APK 미완료:** Android SDK CMake 3.22.1/Ninja에서 React Native Gesture Handler C++ 코드 생성 객체 경로 문제(`ninja: error: mkdir(...)`)로 ARM64 및 x86_64 릴리스 빌드 모두 실패했습니다. 실제 휴대폰에 설치할 APK는 CMake/Ninja 빌드 환경 개선 후 별도 서명·검증이 필요합니다.

## 데이터/보안/기능 범위

- 기관 RSS에서 수집 가능한 범위만 통합합니다. 기관의 모든 역사적 자료나 무료 전문을 보장하지 않습니다.
- 앱 전용 서버, 회원가입, 사용자 API 키 서버 저장은 없습니다.
- AI 요약은 사용자의 명시적 요청에 따라 추출 가능한 공식 PDF·웹페이지 본문을 OpenAI, Anthropic 또는 Gemini API로 보냅니다. 업체별 개인 키를 SecureStore에 저장하며 사용 모델·호출 가능 여부·이용료는 사용자 계정의 조건을 따릅니다. PDF 스캔본·접근 제한 페이지는 초록으로 몰래 대체하지 않습니다. 실제 유료 호출은 개인 키 없이 테스트하지 않았습니다.
- 공개 원문 PDF와 접근 가능한 공식 웹페이지 텍스트를 오프라인으로 저장하고 앱 안에서 읽을 수 있습니다. PDF 텍스트 추출·분할 AI 분석을 제공하며, 스캔 PDF OCR·로그인·유료 원문 접근·원문 전체 검색·자동 동기화는 지원하지 않습니다.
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
