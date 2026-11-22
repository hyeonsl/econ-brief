# EconBrief — 경제연구기관 통합 리더

Android 우선 React Native + Expo SDK 58 + TypeScript 기반 프로토타입입니다. 앱 전용 서버 없이 공식 RSS를 직접 조회하며, 구독·북마크·AI 요약은 기기에 저장합니다.

## Reuters UI 벤치마킹 (2026-11-22)

사용자가 제공한 Reuters Android 앱 스크린샷의 **정보 구조 및 인터랙션**을 참고하되 Reuters 로고·사진·코드·상표는 사용하지 않았습니다.

- **홈**: 브랜드·검색, Today 및 기관별 가로 탭, 기관 탭 편집 + (구분선 없음), 자료 유형 다중 선택 칩(0개 또는 전체 선택 시 모든 자료 표시), 최신순 목록. All 칩과 중복 기관명·자료건수·갱신 버튼 행은 없음
- **+ 기관 탭 편집**: Reuters 스타일 하단 시트, Today 고정, 기관 추가·제거, 왼쪽 핸들 실제 드래그 순서 변경, 기본값 복원, 완료
- **피드**: 피드(선택 기관·자료 유형·키워드 다중 선택 필터) / 저장(북마크)만 유지. Following은 제거. 키워드 칩은 0개 또는 모두 선택 시 전체 구독 자료를 표시. 필터 칩은 자료 목록 위에 투명 배경으로 배치하여 뒤의 텍스트가 비쳐 보이도록 처리
- **피드 설정**: 기관·자료 유형, 키워드, OpenAI·Anthropic·Gemini 개인 API 키 및 업체별 모델, 요약 언어·형식. 세 업체 API 키는 SecureStore에 분리 저장하며 선택한 업체 API만 직접 호출
- **메뉴**: 관심 주제, 기관 바로가기, 구독 및 AI 설정, 환경설정
- **환경설정**: 한국어·English 언어 전환, Light / System / Dark, 8가지 전체 컬러 테마, 초록 표시 및 글자 크기, 오프라인 저장 범위 안내. 이미지 숨기기 설정은 제거했습니다.
- **자료**: 제목 우선 헤드라인과 초록(원본 RSS에 없으면 사실 안내). RSS의 문단·줄바꿈 구조를 보존하며, 이미 저장된 긴 단일 문단 초록은 읽기 화면에서 문장 경계 기준으로 보기 쉽게 분할. 기관·유형·상대 발행 시각, 실제 RSS 이미지, 북마크·더보기, 공식 원문 링크

기본 UI 언어는 한국어이며 설정에서 English로 전환할 수 있습니다(원문 제목과 초록은 번역하지 않습니다). 기본 테마는 다크+오렌지이며 사용자 설정으로 8가지 전체 색상 팔레트와 Light/System/Dark를 조합할 수 있습니다. 홈·피드에서 목록을 아래로 스크롤하면 최상단 제목 영역만 접히며, 기관·자료 유형·피드 필터 탭은 상단에 고정됩니다. 위로 스크롤하면 제목이 다시 펼쳐집니다. 선택바와 하단 메뉴바의 수평 구분선은 표시하지 않습니다. 목록 위에서 좌우로 스와이프하면 홈 기관 탭 또는 피드·저장 탭을 변경할 수 있습니다.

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

공통 수집·정규화 코드는 `src/lib/sources.ts`, 로컬 SQLite/SecureStore는 `src/lib/storage.ts`에 있습니다.

## 개발

```powershell
npm install
npx tsc --noEmit
npm test
npm run test:feeds
npm run test:institutions
npx expo export --platform android
```

### Windows Android 빌드

원본 프로젝트는 `C:\Users\gumtr\Workspace\Projects\.agent\econbrief`에 보관합니다. Windows CMake의 경로 길이 문제 때문에 실제 네이티브 빌드는 짧은 임시 경로 `C:\eb`에서 수행했습니다. 현재 코드는 Metro 개발 모드로 Android 에뮬레이터에서 검증했습니다. 독립 실행형 릴리스 APK는 경로 길이 제한으로 아직 생성하지 못했습니다.

- `econbrief-debug.apk`: Metro 개발 서버 연결이 필요한 네이티브 개발용 APK. 이번 UI 변경은 해당 개발 앱에 최신 Metro 번들로 실행했으며 기존 APK만으로 최신 JavaScript 기능을 독립 실행할 수는 없습니다.
- 독립 실행형 릴리스 APK는 **아직 생성하지 못했습니다**. Windows 환경의 Android SDK CMake 3.22.1/Ninja에서 React Native 새 아키텍처의 C++ 객체 경로 길이 제한으로 `assembleRelease`가 실패했습니다. 별도 최신 CMake/빌드 환경에서 추가 검증이 필요합니다.

## 데이터/보안/기능 범위

- 기관 RSS에서 수집 가능한 범위만 통합합니다. 기관의 모든 역사적 자료나 무료 전문을 보장하지 않습니다.
- 앱 전용 서버, 회원가입, 사용자 API 키 서버 저장은 없습니다.
- AI 요약은 사용자의 명시적 요청에 따라 선택한 RSS 초록/발췌문만 외부 OpenAI, Anthropic 또는 Gemini API에 보냅니다. 업체별 개인 키를 SecureStore에 저장하며 사용 모델·호출 가능 여부·이용료는 사용자 계정의 조건을 따릅니다. 각 업체의 실제 유료 호출은 개인 키 없이 테스트하지 않았습니다.
- 원문 PDF의 오프라인 저장·자동 전문 추출·내장 스마트 리더는 **아직 제공하지 않습니다**. 원문은 기관 공식 페이지로 엽니다.
- 저장된 제목/초록/북마크/이미 생성된 AI 요약은 오프라인 열람할 수 있습니다.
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
