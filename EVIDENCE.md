# EVIDENCE — 수정 검수관 (revision-guard-agent) 1호

> 2026-12-25 실측 증빙. 모든 수치는 직접 돌려 얻은 값이며, 재현 명령을 함께 적는다.
> 저장소: https://github.com/changgi/revision-guard-agent · 라이브: https://changgi.github.io/revision-guard-agent/

## 1. 한눈에

| 확인 | 결과 | 근거 |
| --- | --- | --- |
| 벤치마크 (30 시나리오 · 정답 경고 24 · 7회 반복) | Baseline F1 **0.310** → 에이전트 기본 **0.906** → 학습 규칙 후 **0.980** · 미탐 **0** | `BENCHMARK_REPORT.md` · `reports/benchmark.json` · `node scripts/benchmark.mjs --gate --no-write` |
| 거절 → 규칙 → 회귀시험 | 3건 중 2건 활성(R-1 오탐 5→2, R-2 2→1, 미탐 0) · 1건 차단(R-3 미탐 1) | `BENCHMARK_REPORT.md §6` · `tests/policy.test.mjs` |
| 단위 시험 | **42 / 42** 통과 | `npm test` |
| 화면 E2E (Chromium) | 로컬 **29 / 29** · 라이브 **29 / 29** | `python3 tests/e2e_ui.py --base …` · `docs/screenshots/e2e-results.json` · `e2e-results-live.json` |
| `agentic-repo-standard` lint | **PASS 100.0 / 100** (RS-1~RS-10 전부) | `python3 …/repo_standard.py lint --project .` · `docs/verify-report.md` |
| `agentic-repo-standard` run | **PASS** · 체크 7/7 · 기동 220ms (`ready_ms` 한도 1500) | `docs/verify-report.json` · `.verify/` |
| 문서-수치 대조 | **52 / 52** 통과 · 어긋남 0 | `python3 scripts/verify_doc_sync.py --gate` |
| AI 티 정적 스캔 (`slop_scan.py`) | 파일 11 · **fail 0 · warn 0 · info 0** | `python3 …/ui-craft-harness/scripts/slop_scan.py check --path .` |
| UI Craft 감사 (`audit_ui_craft.py`, 라이브) | **100.0 A+** · core 6/6 · extended 9/9 · release gate ok (failed 0 · warned 0) | `python3 …/audit_ui_craft.py --url https://changgi.github.io/revision-guard-agent/` |
| GitHub Actions CI | **success** — run `51753568221` 14초(첫 워크플로) · run `51753835102` 21초(최신) | https://github.com/changgi/revision-guard-agent/actions/runs/51753835102 |
| GitHub Pages | **success** — pages build `51753833381` · 라이브 `/` **200**, 12,532 B(OG 카드 반영 후) · `/app/app.js` 200 · `/reports/benchmark.js` 200 | https://changgi.github.io/revision-guard-agent/ |

## 2. 벤치마크 실측 (7회 반복 평균 · 시스템당 210회 실행)

| 시스템 | 정밀도 | 재현율 | F1 | TP | FP | FN | 오알람률 | 지연 중앙(ms) | p95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 단순 Baseline (키워드·줄 diff) | 0.217 | 0.542 | 0.310 | 13 | 47 | 11 | 78.3% | 0.02 | 0.05 |
| 에이전트 · 기본 규칙 | 0.828 | 1.000 | 0.906 | 24 | 5 | 0 | 17.2% | 0.12 | 0.29 |
| **에이전트 · 학습 규칙 후** | **0.960** | **1.000** | **0.980** | **24** | **1** | **0** | **4.0%** | **0.12** | **0.30** |

- 코퍼스 30개 · 정답 경고 24건: 누락된 수정 9 · 의미·수치 훼손 5 · 부탁 안 한 변경 5 · 조용히 넘길 변경 6 · 판단 갈림 2 · 복합 3. 문서 유형: 공고·안내 16 · 제안서 4 · 코드 4 · 계약서 2 · 원고 2 · 보고서 2.
- 7회 반복에서 정밀도·재현율·F1 은 매번 같았다(결정적). 지연만 달라졌다: 학습 후 평균 0.138ms ± 0.082ms, 최소 0.05 · 최대 0.61 · p95 0.30. Baseline 평균 0.026ms ± 0.047ms.
- 학습 후 남은 오탐 1건 = S12 “총 예산은 3억 원입니다.” → “총 예산은 3억 원 규모로 편성했습니다.” 재작성(사람 판단 대기 회색 지대).
- 게이트(`--gate`) 통과 기준 6개: 재현율 1 · 정밀도 ≥ 0.95 · Baseline F1 + 0.25 초과 · 기본 규칙 대비 학습 효과 · Baseline 에 미탐 존재 · 학습 2건 활성/1건 차단 — 6/6 PASS.

## 3. 거절 → 규칙 → 회귀시험 (화면에서 직접 확인한 흐름)

| # | 화면 시나리오 | 거절 사유 | 회귀시험 결과 | 판정 |
| ---: | --- | --- | --- | --- |
| 1 | S20 운영 회의록 · 표현 다듬기 2곳 | 표현 다듬기·말바꿈은 허용 | 오탐 5 → 2 (−3) · 미탐 0 | R-1 활성화 |
| 2 | S29 제안서 지침 · 재작성 1곳 | 이 변경만 넘어감 | 오탐 2 → 1 (−1) · 미탐 0 | R-2 활성화 |
| 3 | S11 위탁 운영 · 기간 30일→60일 | 이 변경만 넘어감 | 오탐 1 → 1 (변화 없음) · **미탐 1** | R-3 차단 |

E2E 가 실제 Chromium 으로 같은 흐름을 몰았다: S12 재작성 거절 → “규칙 활성화 · 오탐 1 → 0 · 미탐 0” 표시, 알림 카드 2 → 1; S11 수치 경고 거절 → “규칙 차단 · 미탐 1건 — 규칙 차단” 표시와 놓친 경고(S11 · 기간 30일→60일) 목록.

## 4. 화면 증빙 (docs/screenshots/)

| 파일 | 무엇을 보여 주나 |
| --- | --- |
| `01-analyze-desktop.png` | 검수 첫 화면(1440px) — S27 자동 검수: 지시 2 · 반영 1 · 경고 2 · 조용히 1, 경고 카드와 조용히 넘긴 카드 |
| `02-hitl-approved.png` | S01 경고를 “타당 · 재수정 요청”으로 승인 → 승인한 경고 목록으로 이동 |
| `03-reject-reasons.png` | S12 경고의 거절 사유 선택 상자(4가지 사유 + 메모) |
| `04-rule-activated.png` | S12 재작성 거절 → 회귀시험 통과(오탐 1 → 0 · 미탐 0) → R-4 활성화, 카드가 조용히 통과로 내려가고 “학습 규칙” 표시 |
| `05-rule-blocked.png` | S11 수치 경고 거절 → 미탐 1건으로 규칙 차단, 차단 사유 표시 |
| `06-replay.png` | 재생 화면 — S27 9단계 타임라인(6단계 classify_changes 선택)과 단계 데이터 |
| `07-rules.png` | 규칙 화면 — 활성 R-1·R-2·R-4, 차단 R-3·R-5, 스크립트 학습 기록 3건, 결정 기록 |
| `08-benchmark.png` | 벤치마크 화면 — 3시스템 비교표, F1 막대, 코퍼스 구성, 7회 반복, 시나리오별 FP/FN, 학습 표 |
| `09-how.png` | 작동 방식 — 5대 필승 구조 · 9단계 파이프라인 · 한계 |
| `10-analyze-390.png` | 390px 좁은 화면 — 가로 넘침 0 |
| `og-cover.png` | 1200×630 공유 카드(og:image) |
| `e2e-results.json` · `e2e-results-live.json` | 로컬·라이브 E2E 29검사 원시 결과 |

## 5. 저장소 · 커밋 · 배포

- 저장소: https://github.com/changgi/revision-guard-agent (public, MIT)
- 커밋: `beb0b24` v1.0.0 (44파일 8,726줄) → `4823cdd` CI 워크플로(웹 편집기로 추가 — GitHub App `workflows` 권한 제한) → `e55f931` OG 공유 카드·canonical·overflow clip
- CI: `.github/workflows/ci.yml` — 구문 검사 → `npm test`(42) → `node scripts/benchmark.mjs --gate --no-write` → `python3 scripts/verify_doc_sync.py --gate` → 서버 `/api/health`·`/`·`/app/app.js` 200. run `51753568221` **success 14s**, run `51753835102` **success 21s**.
- Pages: `main` / `/ (root)` (Deploy from a branch) — pages build `51753833381` **success** 후 라이브 200. 라이브 E2E 29/29 통과(같은 Chromium, GitHub Pages 대상).
- `agentic-repo-standard` 구성: `docs/PRODUCT.md` · `DESIGN.md` · `docs/SECURITY.md` · `.claude/skills/verify/SKILL.md` + `verify.recipe.json` · `docs/WEEKLY_MAINTENANCE.md` · `AGENTS.md` 절. lint 10/10 게이트 100.0, run 7/7 체크 PASS(기동 220ms, `ci_p90_minutes` 는 못 잼 N/A).

## 6. Google Drive 백업

- `peacle`(폴더 `17Bdq5_KlIoiXu69X8JAibyOWtTWMZ8dL`) 아래 `2026_타산지석1호_revision-guard-agent_20261225` 폴더.
- 업로드: `revision-guard-agent_20261225.zip`(저장소 원문 + 스크린샷 + 실측), `BENCHMARK_REPORT.md`, `EVIDENCE.md`, `README.md`, `benchmark.json`, 대표 스크린샷 7장.

## 7. 확인하지 못한 것 · 경계

- `ci_p90_minutes` 예산은 `run` 이 직접 재지 못해 N/A 로 남겼다(실측 CI 실행 14s · 21s).
- 화면 E2E 는 레시피의 필수 체크가 아니다(Chromium 이 없는 CI 에서도 레시피가 통과해야 하므로). 로컬·라이브에서 따로 돌려 29/29 확인.
- 에이전트는 결정적 규칙 기반이라 사전에 없는 뜻의 미묘한 변화·일반 고유명사는 잡지 못한다(표현 다듬기/다시 쓰기 알림으로 사람에게 올림). 공백만 다른 치환은 지시로 해석하지 않는다.
- 아직 하지 않은 것: 다른 타산지석 2~10호 프로젝트(각각 별도 핸드오프).
