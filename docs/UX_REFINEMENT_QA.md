# EconBrief — UI 개선 회귀 검증 (2026-11-22)

작업 대상: `src/app/index.tsx`, `src/ui`, `src/lib/sources.ts`, `src/lib/storage.ts`. 기존 RSS 구독과 SQLite/북마크를 유지하면서 실제 Android 에뮬레이터에서 변경사항을 검증했습니다.

## 사용자 피드백에 대한 구현

| 번호 | 사용자 요청 | 구현 및 확인 |
|---|---|---|
| 1 | 홈 기관 편집 + 옆 구분선 제거 | `UnderlineTabs`의 + 버튼 왼쪽 border 제거; `qa-new-home2.png` 및 `qa-bis.png` |
| 2 | BIS 자료 없음 오류 | BIS 공식 RDF RSS는 `title`이 배열로 파싱되는 중복 제목 태그를 사용. `val()`의 배열 처리 및 `paper.simpleTitle` fallback으로 수정. `npm run test:feeds`에서 20건 확인, 실제 앱 `qa-bis.png` |
| 3 | 목록 초록 누락 | 최상위 2개 카드에만 보이던 제약을 제거하고 모든 카드에 초록 표시. RSS 원본에 초록이 없으면 고지. 오래된 SQLite 캐시에 남아 있던 HTML 문자를 불러올 때도 정리 |
| 4 | 홈·피드 자료명/수량/갱신 시각·버튼 행 제거 | 별도 중복 머리글 행 제거. 자료 수집 새로고침은 목록 아래로 당기는 Pull-to-refresh 유지 |
| 5 | 자료 유형 선택바 둥근 버튼 | `RoundedFilterTabs` 컴포넌트 도입: 기관별 자료 종류와 피드 키워드에 적용 |
| 6 | 전체 테마 색상 | 오렌지, 오션 블루, 에메랄드, 바이올렛, 틸, 로즈, 레드, 골드 8개. 배경/패널/선택/구분선/버튼 색상을 일괄 선택, `Prefs.accentTone`에 저장. `qa-ocean-light.png`, `qa-ocean-dark.png` |
| 7 | 스크롤 방향에 따른 상단 접기/펼치기 | 스크롤 누적 방향에 따라 헤더 높이와 투명도를 190ms 애니메이션으로 전환. 홈 `qa-folded.png`/`qa-expanded.png`, 피드 구독 `qa-following-fold.png`/`qa-following-expand.png` |
| 8 | 좌우 스와이프 탭 변경 | `PanResponder`로 가로 이동을 인식하고 기사 클릭과 충돌 방지. 홈 Today→BOK `qa-swipe-fixed.png`, 피드→구독→저장 `qa-v2-following.png`/`qa-v2-saved.png` |

## 발견한 버그 및 해결

1. **BIS 항목 전부 소실:** RDF 파서의 제목 데이터 타입 불일치 → 제목 배열 지원, 제목·초록·작성자·날짜 검증. RSS URL은 공식 `https://www.bis.org/doclist/bis_fsi_publs.rss`.
2. **피드 초록 일부 미표시:** `featured && showExcerpt` UI 조건 → `showExcerpt`로 변경하여 전체 카드 적용. HTML 엔티티를 반복 디코딩하여 본문 누락과 가독성 문제도 해결.
3. **좌우 스와이프 시 상세 페이지 열림:** `onTouchEnd` 처리보다 아이템 `onPress`가 우선되어 의도치 않게 진입 → 부모 `PanResponder`의 수평 이동 포착 및 수직 움직임과의 방향 비교로 개선.

## 검증 범위 및 제약

- `npm test`: BIS RDF, 한국어 RSS 특수문자, HTTPS/ID 중복, 캐시 특수문자 디코딩 테스트 4건.
- `npm run test:feeds`: BIS 실시간 공개 RSS 20건에 제목/초록/링크 존재 확인.
- `npx tsc --noEmit` TypeScript 엄격 검사.
- `npx expo export --platform android` Android JS/Hermes 번들.
- React Native 개발 모드 에뮬레이터(`emulator-5554`)에서 터치/스크롤/화면 캡처 직접 검증.
- AI 실제 유료 API 호출/전문 PDF 추출 및 독립 실행형 Release APK는 이번 UI 범위가 아니며 검증하지 않았습니다. `econbrief-debug.apk`는 Metro 연결이 필요합니다.
- 캡처 `qa-*.png`는 원본 PC 프로젝트 폴더에 남기고 Git에는 포함하지 않았습니다.

## 수업 과제용 개선 기록

- **1차 개선(데이터 정확성):** BIS RDF 비정형 제목·초록과 특수문자 처리.
- **2차 개선(정보 가독성):** 본문 초록 확대, 중복 UI 제거, 둥근 자료 필터 및 8가지 컬러 팔레트.
- **3차 개선(조작성):** 스크롤 반응형 헤더, 좌우 스와이프 탭, 기사 선택 충돌 수정 및 Android QA.

## 추가 수정 — 제목 영역만 접기·구분선 제거 (2026-11-22)

- 스크롤 시 **홈 EconBrief/검색**, **피드 내 피드/설정** 제목 높이 72만 접도록 분리함. 상단 기관 탭과 자료 유형 버튼, 피드/구독/저장 탭·관심 키워드 버튼은 항상 노출.
- 기관·피드 탭 아래 수평 구분선(`UnderlineTabs`), 자료 유형 및 관심 키워드 선택바 아래 구분선(`RoundedFilterTabs`), 하단 홈·피드·메뉴 내비게이션 위 구분선 제거. 활성 탭 밑줄, 둥근 필터 버튼의 선택 표시 및 자료 카드 간 구분선은 유지.
- 화면 전환 시 제목만 투명해지고 빈 높이가 남던 문제는 제목 높이를 고정값 72로 설정하여 해결.
- Android 검증: `qa-tabs-home-before.png`, `qa-tabs-home-collapsed.png`, `qa-tabs-home-expanded.png`, `qa-pinned-feed-fixed.png`, `qa-pinned-feed-expanded.png`; 원격 PC에만 저장. TypeScript 검사, 단위 테스트 4건, Android JS export 통과.
