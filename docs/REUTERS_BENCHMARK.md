# EconBrief UI 벤치마킹 기록

기준: 사용자가 제공한 Reuters Android 앱 스크린샷 5장(홈, 피드, 기관 섹션 편집, Preferences, Menu)

## 참고 요소와 EconBrief에 반영한 방식

| Reuters 참고 패턴 | EconBrief 구현 | 차이 및 이유 |
|---|---|---|
| 검은 배경·주황색 선택 상태 | 어두운 배경과 주황색 밑줄·북마크 상태 | Reuters 로고·브랜드 자산은 사용하지 않음 |
| Home 상단 섹션 탭 + | Today + BOK/BIS/Fed/ECB + 기관 시트 | 뉴스 주제 대신 공식 연구기관을 섹션으로 사용 |
| Customize Section Bar | Today 고정, 드래그 기관 순서 조정, 추가·삭제·초기화 | 이동·선택 상태가 사용자 SQLite에 저장됨 |
| My News: Feed/Following/Saved | 피드(키워드 맞춤)/구독(기관 최신)/저장(북마크) | 기사 추천 대신 기관·자료유형·키워드 조합 |
| News headline lists and thumbnails | 제목·기관·자료유형·발행 시점, RSS 이미지 있을 때만 썸네일 | PDF 자료는 이미지가 없는 경우가 많으므로 가짜 썸네일 사용하지 않음 |
| Preferences: Light/System/Dark | 3분할 테마, 이미지 숨기기, 초록 표시, 글자 크기 | PIP·영상 자동재생은 경제 PDF 리더의 주요 기능이 아니므로 제외 |
| Menu category listings | 관심 주제, 기관 바로가기, 구독 관리, AI 설정 | 기관을 클릭하면 홈 해당 기관 탭으로 이동 |

## 단계적 개선 기록 (학기 과제의 improvement 자료)

**기초 구현:** 밝은 배경의 단일 뉴스 목록, 둥근 기관 칩, ↑/↓ 순서 제어, 기본 RSS·SQLite·북마크 기능.

**개선 1 — 탐색 가독성:** Reuters식 어두운 뉴스 리더, Today 및 기관 밑줄형 탭, 주요 헤드라인 강조, 발행기관·자료유형·상대 날짜 표시. 확인: Android 홈 화면에 334건 표시.

**개선 2 — 개인화 조작:** 기관 편집 하단 시트, 드래그 순서 변경, 고정 Today, 기관 추가·제거, 피드/구독/저장 구분, 키워드 탭. 확인: BIS를 드래그해 BOK → Fed → ECB → BIS 순서로 변경함. 피드 66건 표시.

**개선 3 — 접근성 및 읽기 경험:** Light/System/Dark 설정, 실제 테마 전환, 이미지 표시 선택, 초록 표시, 글자 크기, 상세 원문 열기·선택형 AI 요약. 확인: 밝은 테마와 어두운 테마의 실제 Android 캡처.

## 확인 방법

- `npx tsc --noEmit`: 타입 검사
- `npx expo export --platform android`: Android JS 번들
- Android 에뮬레이터 freesia_test에서 UI·자료 로딩 검증
- `reuters-home-qa.png`, `reuters-feed-qa.png`, `reuters-customize-qa.png`, `reuters-preferences-dark-qa.png`, `reuters-preferences-light-qa.png`: 화면 증빙
- `reuters-drag-qa.png`, `reuters-reordered-home-qa.png`: 드래그 순서 변경 검증
- 최신 개발용 Android 네이티브 앱에 `userInterfaceStyle: automatic` 반영 후 시스템 어두운/밝은 모드의 동적 전환 검증 (`reuters-final-system-dark-qa.png`, `reuters-final-system-light-qa.png`)
- Windows CMake 3.22.1의 신규 아키텍처 C++ 경로 제한으로 독립 릴리스 APK는 미생성; 개발용 APK 및 Android Metro 실행은 확인

## 유의사항

UI·인터랙션 구조만 참고합니다. Reuters 원본 로고·뉴스 이미지·기사·유료 콘텐츠는 복제하지 않습니다. 공개 경제연구기관 RSS의 메타데이터를 이용하고 전문 PDF는 기관 사이트로 연결합니다.
