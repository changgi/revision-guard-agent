# 수정 검수관 — Revision Guard

**수정본에서 빠진 수정, 부탁 안 한 변경을 찾습니다.**

문서·계약서·공고·원고·코드를 고쳐 달라고 보냈는데 수정본이 돌아왔을 때, 시킨 대로 됐는지 한 줄씩 대조하느라 30분이 날아갑니다. 수정 검수관은 **수정 지시 세트**와 **원본 v1**, **수정본 v2**를 받아 ① 요청했는데 빠진 수정 ② 요청하지 않았는데 바뀐 것 ③ 지시 없이 바뀐 수치·부정·반의어·고유명사를 짚습니다. 그리고 오탈자·표기 서식·합의된 말투·허용 동의어처럼 **조용히 넘길 일**과 **사람에게 물을 일**을 가릅니다.

- 라이브 데모: **https://changgi.github.io/revision-guard-agent/** (GitHub Pages, 브라우저 안에서 결정적으로 실행 — 서버 없음)
- 벤치마크 전문: [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md)
- 증빙: [EVIDENCE.md](EVIDENCE.md)

> 2026 LangChain Personal Agent Hackathon 심사 총평(타산지석)의 5대 필승 구조를 그대로 구현한 10대 프로젝트 중 **1호**. 모티브는 1위 “수정본에서 빠진 수정·몰래 바뀐 부분 대조”.

---

## 30초 데모 (화면에 그대로 있는 순서)

1. **검수** 탭 — 시나리오 30개(누락 9 · 의미·수치 훼손 5 · 부탁 안 한 변경 5 · 조용히 넘길 변경 6 · 판단 갈림 2 · 복합 3). S27을 열면 경고 2건(제출 방법 치환 누락, 착수금 30% → 40% 몰래 변경)과 조용히 넘긴 변경 1건(날짜 표기 정리)이 바로 나옵니다.
2. **HITL 승인/거절** — 경고 카드의 `타당 · 재수정 요청` 또는 `거절…` → 사유 선택(표현 다듬기 허용 / 표기·서식 허용 / 낮은 위험은 조용히 / 이 변경만 넘어감) → `거절하고 회귀시험 돌리기`.
   - S12의 판단 갈림 재작성을 “이 변경만 넘어감”으로 거절 → 과거 30개 시나리오 회귀시험 **오탐 1 → 0 · 미탐 0** 통과 → 규칙 `R-4` 활성화, 경고 2 → 1건.
   - S11의 수치 훼손 경고를 거절 → 회귀시험에서 **미탐 1건**(기간 30일→60일을 놓침) → 규칙 **차단**.
3. **재생** 탭 — 지시 해석부터 HITL 승인 요청까지 9단계 도구 호출(`parse_instructions` → `align_revision` → `extract_evidence` → `match_requirements` → `scan_integrity` → `classify_changes` → `load_policy` → `apply_policy` → `escalate_hitl`)과 각 단계의 데이터를 타임라인으로 재생합니다.
4. **규칙** 탭 — 활성 규칙, 차단된 후보(놓치게 되는 정답 경고 목록), 스크립트 학습 기록 3건, 내가 내린 결정 기록.
5. **벤치마크** 탭 — Baseline · 에이전트 기본 · 에이전트 학습 후 비교표, 7회 반복 분산, 시나리오별 FP/FN.

---

## 실측 결과 (단순 Baseline 대비 · 같은 30개 시나리오 · 7회 반복)

| 시스템 | 정밀도 | 재현율 | F1 | TP | FP | FN | 오알람률 | 지연 중앙(ms) | p95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 단순 Baseline (키워드·줄 diff) | 0.217 | 0.542 | 0.310 | 13 | 47 | 11 | 78.3% | 0.02 | 0.05 |
| 에이전트 · 기본 규칙 | 0.828 | 1.000 | 0.906 | 24 | 5 | 0 | 17.2% | 0.12 | 0.29 |
| **에이전트 · 학습 규칙 후** | **0.960** | **1.000** | **0.980** | **24** | **1** | **0** | **4.0%** | **0.12** | **0.30** |

- 코퍼스: **시나리오 30개 · 정답 경고 24건** · 7회 반복(시스템마다 210회 실행). 판단은 결정적이라 정밀도·재현율은 회차마다 같고 지연만 달라진다.
- 에이전트는 기본 규칙만으로 정답 경고 24건을 모두 잡습니다(미탐 0). 남은 오탐 5건 중 4건이 사람의 거절 2건으로 규칙이 되어 내려갔고, 마지막 1건(S12 재작성)은 아직 사람이 판단하지 않은 회색 지대입니다.
- 사람이 거절한 3번째 사유(수치 훼손 경고를 넘기려는 시도)는 회귀시험에서 미탐 1건이 생겨 **차단**되었습니다 — “미탐 0건 + 오탐 감소”를 모두 만족해야만 규칙이 활성화됩니다.
- Baseline은 삭제·추가 지시를 이해하지 못하고(미탐 11건) 오탈자·날짜 표기·말투 교정까지 무단 변경으로 올립니다(오탐 47건). 자세한 정의·산식·시나리오별 표는 [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md).

---

## 5대 필승 구조 ↔ 이 저장소

| # | 원칙 | 구현 |
| --- | --- | --- |
| 1 | **초선명 고통 1점** | “수정본 대조” 하나만. 작성·자동 수정·번역·요약은 하지 않는다 |
| 2 | **Quiet vs Alert + HITL** | `engine/guard.js` 의 6단계 분류(오탈자·서식·말투·동의어 = quiet, 누락·무단 변경·수치/부정/반의어/고유명사 훼손·표현 다듬기 = alert) + 카드별 승인/거절 UI·API(`POST /api/decide`) |
| 3 | **거절 이유 → 규칙화 → 과거 회귀시험** | `engine/policy.js` — `buildRuleCandidate` → `validateCandidate`(30개 코퍼스 전체에 적용해 전/후 비교) → 미탐 0 & 오탐 감소일 때만 `active`, 아니면 `blocked` + 차단 사유 |
| 4 | **Baseline 대비 실측 + 다회 반복** | `engine/baseline.js`(키워드·줄 diff) vs 에이전트. `scripts/benchmark.mjs` 7회 반복 → `reports/benchmark.json` → [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md) |
| 5 | **Trace + Replay 웹 UI + 표준 100점** | 9단계 trace 를 남기고 재생 화면에서 타임라인·스테이지로 재생. `agentic-repo-standard` lint 100.0 · run PASS |

---

## 판단 파이프라인 (9단계)

```
지시 세트 ─▶ 1 parse_instructions ─ 지시를 바꾸기·삭제·추가 요구사항으로 구조화
v1 · v2  ─▶ 2 align_revision      ─ 문장(코드는 줄) 정렬 · 바뀐 단위(수정·삭제·추가)
         ─▶ 3 extract_evidence    ─ 수정된 문장의 글자 단위 차이(지운 글·더한 글)
         ─▶ 4 match_requirements  ─ 지시별 반영·누락·부분 반영·불일치
         ─▶ 5 scan_integrity      ─ 지시 없이 달라진 수치(multiset 대조)
         ─▶ 6 classify_changes    ─ 지시 밖 변경을 아래 10여 분류로
              meaning_damage : 부정 뒤집힘 · 반의어 · 고유명사(따옴표 말·영문명·법인명) · 수치
              unsolicited    : 문장 삭제/추가 · 다시 쓰기 · (코드) 변경
              quiet          : 오탈자·띄어쓰기/문장부호 · 날짜·단위 표기 서식 · 말투 통일 · 허용 동의어
              gray           : 표현 다듬기(사전에 없는 말바꿈) → 낮은 위험 알림, 거절하면 규칙
         ─▶ 7 load_policy         ─ 기본 조용 규칙 4종 + 학습 규칙
         ─▶ 8 apply_policy        ─ 학습 규칙이 맞는 알림을 조용히 내림(사유 표시)
         ─▶ 9 escalate_hitl       ─ 남은 경고를 사람 승인 요청으로
```

- **정렬**: 양쪽을 정규화(공백·문장부호 제거)해 LCS 로 고정점을 잡고, 사이 빈 구간은 글자 유사도 순서 보존 짝짓기(문장이 고쳐진 경우). 공백만 달라도 “바뀜” 단위로 남긴다.
- **수치 무결성**: 지시의 원래 값·바꿀 값을 “허용된 변화”로 두고, 문장 안에서 그 밖의 수치가 사라지거나 생기면 `지시 없이 수치가 바뀌었습니다`(높음).
- **판단은 결정적**: 언어 모델을 부르지 않는다. 같은 입력·같은 규칙 → 같은 결과. 오프라인에서도, GitHub Pages 에서도 그대로 동작한다.
- **한계**: 사전에 없는 뜻의 미묘한 변화(어조·암시)와 일반 한국어 고유명사는 잡지 못해 “표현 다듬기/다시 쓰기”로 올려 사람에게 묻는다. 공백만 다른 치환(“지원기간→지원 기간”)은 공백을 걷어낸 비교 때문에 지시로 해석하지 않는다. 자세한 한계는 [BENCHMARK_REPORT.md §8](BENCHMARK_REPORT.md).

---

## 저장소 구조

```
index.html                  GitHub Pages 진입 (정적, 의존성 0)
app/app.js · app/styles.css 검수 · 재생 · 규칙 · 벤치마크 · 작동 방식 화면
engine/
  guard.js                  검수 에이전트 핵심(9단계 trace · 분류 · 정책 적용)
  policy.js                 거절 → 규칙 후보 → 회귀시험 → 활성/차단 · 스크립트 학습
  evaluate.js               TP/FP/FN · 정밀도/재현율/F1/오알람률
  baseline.js               단순 키워드·줄 diff Baseline
  text.js · lexicon.js      문장 자르기 · 글자 diff · 수치/날짜/부정/고유표현 · 동의어·말투·반의어 사전
data/scenarios.js           벤치마크 코퍼스 30개 + 학습 에피소드 3건
reports/benchmark.json|js   7회 반복 실측 결과(브라우저용 모듈 사본 포함)
scripts/benchmark.mjs       벤치마크 실행 · --gate
scripts/verify_doc_sync.py  문서 수치 ↔ 실측 대조
server/server.mjs           로컬 서버(정적 + HITL API), 의존성 0
tests/                      단위 시험 42개 + 화면 E2E 29검사(tests/e2e_ui.py)
docs/                       PRODUCT · SECURITY · WEEKLY_MAINTENANCE · screenshots
.claude/skills/verify/      verify 스킬 + verify.recipe.json (빌드→실행→확인→수치)
BENCHMARK_REPORT.md · EVIDENCE.md · DESIGN.md · AGENTS.md
```

## 직접 돌리기

```bash
# Node 20+ · Python 3.9+ (E2E 는 playwright + chromium)
node scripts/benchmark.mjs --verbose          # 벤치마크 7회 반복 → reports/benchmark.json
node scripts/benchmark.mjs --gate             # 통과 기준 검사 (종료코드 0/1)
npm test                                      # 단위 시험 42개
python3 scripts/verify_doc_sync.py --gate     # 문서-수치 대조

HOST=127.0.0.1 PORT=8787 node server/server.mjs      # http://127.0.0.1:8787
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots

# 에이전트 표준 레시피(빌드→실행→health→확인→수치)
python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py lint --project .
python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py run  --project . --out .verify
```

브라우저 화면은 정적 파일만으로 동작하므로 GitHub Pages 에서 서버 없이 열립니다. 학습 규칙과 승인/거절 결정은 브라우저 `localStorage` 에만 저장됩니다.

## HITL API (로컬 서버)

| 메서드 · 경로 | 하는 일 |
| --- | --- |
| `GET /api/health` | `{ok:true, service, version, scenarios:30, activeRules}` |
| `GET /api/scenarios` | 시나리오 30개(원문 v1·v2·지시·정답) |
| `POST /api/analyze` | `{scenarioId}` 또는 `{v1, v2, instructions[], docType}` → 판단 결과 + trace |
| `POST /api/compare` | 같은 입력에 대해 에이전트와 Baseline 을 각각 채점 |
| `POST /api/decide` | `{scenarioId, findingId, decision:'approve'|'reject', reasonCode?, reasonText?}` → 승인 기록 또는 규칙 후보 + 회귀시험 결과(활성/차단) |
| `GET /api/rules` · `POST /api/reset` | 활성·차단 규칙과 결정 기록 조회 / 학습 초기 상태로 |

## 라이선스

MIT — [LICENSE](LICENSE)
