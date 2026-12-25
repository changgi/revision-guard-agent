# revision-guard-agent — 디자인 규칙 (DESIGN.md)

> 화면의 색 · 글꼴 · 간격 · 컴포넌트를 이 문서의 토큰만으로 정한다. 토큰은 `app/styles.css` 의 `:root` 에 있다.
> 최종 갱신: 2026-12-25

## 색 (Color)

- 종이 계열 바탕: `--bg #f3efe6` · `--surface #fffdf8` · `--surface-2 #f8f4ea`, 먹색 글자 `--ink #1b1915`, 보조 글자 `--muted #6b6457`, 헤어라인 `--line #dcd4c4`.
- 강조는 단 하나, 주홍 `--accent #b23a1e` / 진한 글자 `--accent-ink #7c2410` / 옅은 바탕 `--accent-soft #f7e4dc`.
- 상태색: 알림 `--alert #a8261a`(옅은 바탕 `--alert-soft`), 주의 `--warn #8a5a00`(`--warn-soft`), 통과 `--ok #2c6449`(`--ok-soft`), 조용히 통과 `--quiet #4c6357`(`--quiet-soft`).
- 차이 표시: 지운 글 `--del-bg #f7d9d2` / `--del-ink #8c1d13`, 더한 글 `--ins-bg #d8eddf` / `--ins-ink #1f573c`.
- 상단 바는 먹색 `--header-bg #1c1a16` · 크림 글자 `--header-ink #f5efe1`. 그라데이션·번지는 그림자·유리 효과는 쓰지 않는다.

## 글꼴 (Font)

- 제목: `--serif` (Noto Serif KR → Nanum Myeongjo → Apple SD Gothic Neo → Georgia). 굵기 600, 자간 −0.01em.
- 본문: `--sans` (Apple SD Gothic Neo → Malgun Gothic → Noto Sans KR → system). 15px / 줄 높이 1.6 / 굵기 400.
- 코드·도구 이름: `--mono` (ui-monospace 계열). 12–13px.
- 크기 단계: h1 `clamp(28px, 4.2vw, 46px)`, 화면 제목 34px, 섹션 20–24px, 본문 15px, 보조 13px, 라벨 12px. 굵기 800/900·자간 넓은 대문자·이탤릭은 쓰지 않는다.

## 간격 (Spacing)

- 4px 눈금: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64px. 카드 안 여백 16–24px, 카드 사이 12–20px, 섹션 사이 28–32px.
- 본문 폭 최대 1240px, 좌우 여백 24px(640px 이하 16px). 960px 이하에서 두 단 안 → 한 단, 390px 에서 가로 넘침 0.
- 모서리: 작은 요소 8px, 카드 12px, 패널 16px. 알약(999px) 반지름은 쓰지 않는다.

## 컴포넌트 (Component)

- **버튼** `.btn` — 최소 높이 40px(작은 버튼 32px), 10px 모서리, 1px 헤어라인. 변형: `primary`(먹색), `accent`(주홍 — 검수 실행·거절 검증), `danger`(알림 글자), `ghost`. 호버는 색·테두리만 바뀐다(0.16s).
- **패널** `.panel` — 흰 종이 바탕 + 1px 헤어라인 + 16px 모서리, 안 여백 24px.
- **요약 띠** `.summary-bar` — 1px 간격의 셀 5개(지시·반영·경고·조용히·규칙 적용), 숫자는 세리프 24px.
- **경고 카드** `.finding` — 왼쪽 4px 띠(높음 알림·보통 주의·낮음/조용함 회색), 배지 칩, 제목(세리프 17px), 설명, diff 상자, 지시 번호, 승인/거절 버튼. 거절 상자는 사유 라디오 4개 + 메모 + 회귀시험 버튼.
- **회귀시험 결과** `.validation.pass|fail` — 규칙 번호·사유·오탐 전/후·미탐·차단 사유 목록.
- **재생 타임라인** `.tl-step` — 번호·도구 이름(모노)·설명·ms. 현재 단계는 먹색 바탕. 스테이지는 단계 데이터 JSON 을 보여 준다.
- **표** — 헤어라인만, 숫자 칸은 모노 오른쪽 정렬. 가장 좋은 행은 `--ok-soft` 바탕.
- 상태 칩 `.chip` — ok / warn / alert / quiet / neutral 5종. 8px 모서리, 12px 굵기 600.

## 접근성 (Accessibility)

- 본문 대비 4.5:1 이상(`--ink` on `--surface` 약 15:1, `--muted` on `--surface` 약 5.5:1). 상태색 글자는 옅은 바탕 위에서 4.5:1 이상.
- 키보드 초점 표시 `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`, 본문 건너뛰기 링크, `aria-pressed`(시나리오), `aria-current`(내비게이션·재생 단계), `aria-live="polite"`(결과 영역).
- `<h1>` 은 화면에 하나(검수), 나머지 화면 제목은 `<h2 class="h-lg">`. 모든 입력에 `aria-label` 또는 연결된 라벨.
- `prefers-reduced-motion: reduce` 에서 모든 전환·스크롤 애니메이션을 끈다. 터치 요소 `touch-action: manipulation`, 최소 높이 32–40px. 이미지 없음(alt 이슈 없음).
