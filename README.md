# EconBrief — 경제연구기관 통합 리더

Android 우선 React Native + Expo SDK 58 + TypeScript 기반 프로토타입입니다. 앱 전용 서버 없이 공식 RSS를 직접 조회하며, 구독·북마크·AI 요약은 기기에 저장합니다.

## Reuters UI 벤치마킹 (2026-11-22)

사용자가 제공한 Reuters Android 앱 스크린샷의 **정보 구조 및 인터랙션**을 참고하되 Reuters 로고·사진·코드·상표는 사용하지 않았습니다.

- **홈**: 브랜드 + 검색, Today 및 기관별 가로 탭, 주황색 활성 밑줄, 기관별 자료 유형 탭, 최신순 목록
- **+ 기관 탭 편집**: Reuters 스타일 하단 시트, Today 고정, 기관 추가·제거, 왼쪽 핸들 실제 드래그 순서 변경, 기본값 복원, 완료
- **피드**: 피드(선택 기관·자료 유형·키워드 필터) / 구독(키워드 제한 없는 구독 자료) / 저장(북마크)
- **피드 설정**: 기관·자료 유형, 키워드, 사용자의 AI API 키·모델·요약 언어·형식
- **메뉴**: 관심 주제, 기관 바로가기, 구독 및 AI 설정, 환경설정
- **환경설정**: Light / System / Dark, 피드 이미지 숨김, 초록 표시, 글자 크기, 오프라인 저장 범위 안내
- **자료**: 제목 우선 헤드라인, 기관·유형·상대 발행 시각, RSS 이미지가 존재할 때만 썸네일, 북마크·더보기, 상세 화면 및 공식 원문 링크

기본 테마는 다크, 강조색은 주황색입니다. 다크·라이트 색상은 주석 또는 가짜 CSS 전환이 아니라 React Native 상태와 저장된 사용자 설정으로 처리합니다.

## 기관

| 기관 | RSS/출간물 유형 |
|---|---|
| 한국은행 (BOK) | BOK 이슈노트, 경제전망, BOK 경제연구 |
| BIS | BIS·FSI Publications (RSS 1.0/RDF) |
| 미국 연준 (Fed) | FEDS, IFDP, FEDS Notes |
| ECB | Working Papers, Research Bulletin |

공통 수집·정규화 코드는 `src/lib/sources.ts`, 로컬 SQLite/SecureStore는 `src/lib/storage.ts`에 있습니다.

## 개발

```powershell
npm install
npx tsc --noEmit
node verify-feeds.cjs
npx expo export --platform android
```

### Windows Android 빌드

원본 프로젝트는 `C:\Users\gumtr\Workspace\Projects\.agent\econbrief`에 보관합니다. Windows CMake의 경로 길이 문제 때문에 실제 네이티브 빌드는 짧은 임시 경로 `C:\eb`에서 수행했습니다. 최신 코드 동기화 후 `build-standalone.ps1`로 APK를 만들 수 있습니다.

- `econbrief-debug.apk`: Metro 서버가 필요한 개발용 APK (이전 초기 프로토타입 기반)
- 독립 실행형 릴리스 APK는 **아직 생성하지 못했습니다**. Windows 환경의 Android SDK CMake 3.22.1/Ninja에서 React Native 새 아키텍처의 C++ 객체 경로 길이 제한으로 `assembleRelease`가 실패했습니다. 별도 최신 CMake/빌드 환경에서 추가 검증이 필요합니다.

## 데이터/보안/기능 범위

- 기관 RSS에서 수집 가능한 범위만 통합합니다. 기관의 모든 역사적 자료나 무료 전문을 보장하지 않습니다.
- 앱 전용 서버, 회원가입, 사용자 API 키 서버 저장은 없습니다.
- AI 요약은 사용자의 요청에 따라 선택한 RSS 초록/발췌문만 외부 OpenAI API로 보냅니다. 비용·접근 권한은 사용자 책임입니다.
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

QA 캡처 파일은 프로젝트 폴더의 `reuters-*-qa.png`에 있습니다 (Git에는 포함하지 않음).
