import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInstruction, alignUnits, analyzeRevision } from '../engine/guard.js';
import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import { baselineAnalyze } from '../engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline } from '../engine/evaluate.js';
import { learnFromEpisodes } from '../engine/policy.js';

const V1 = `제안 요약
본 제안의 총 사업비는 5,000만 원이며, 계약 기간은 6개월입니다.
문의는 담당자 이메일로 받습니다.
탈퇴 시 남은 이용료는 환불되지 않습니다.`;

test('parseInstruction — 따옴표 둘 바꾸기', () => {
  const r = parseInstruction("'초안'을 '시안'으로 바꿔 주세요.", 0, '초안 검토 회의', '시안 검토 회의');
  assert.equal(r.type, 'replace');
  assert.equal(r.source, '초안');
  assert.equal(r.target, '시안');
});

test('parseInstruction — 「」 괄호와 화살표', () => {
  const r1 = parseInstruction('「이메일을 입력해 주세요」를 「이메일 주소를 입력해 주세요」로 바꿔 주세요.', 0, '이메일을 입력해 주세요', '이메일 주소를 입력해 주세요');
  assert.equal(r1.source, '이메일을 입력해 주세요');
  assert.equal(r1.target, '이메일 주소를 입력해 주세요');
  const r2 = parseInstruction('초안 → 시안', 0, '초안 검토 회의', '시안 검토 회의');
  assert.equal(r2.type, 'replace');
  assert.equal(r2.source, '초안');
  assert.equal(r2.target, '시안');
});

test('parseInstruction — 따옴표 없는 "A을 B로 바꿔" 는 원문에서 대상을 줄여 찾는다', () => {
  const r = parseInstruction('금액 5,000만 원을 4,800만 원으로 바꿔 주세요.', 0, V1, '');
  assert.equal(r.type, 'replace');
  assert.equal(r.source, '5,000만 원');
  assert.equal(r.target, '4,800만 원');
});

test('parseInstruction — 삭제·추가', () => {
  const d = parseInstruction("'탈퇴 시 남은 이용료는 환불되지 않습니다.' 문장을 삭제해 주세요.", 0, V1, '');
  assert.equal(d.type, 'delete');
  assert.equal(d.source, '탈퇴 시 남은 이용료는 환불되지 않습니다.');
  const a = parseInstruction("'환불은 영업일 기준 3일 이내에 처리됩니다.' 문장을 추가해 주세요.", 0, V1, '');
  assert.equal(a.type, 'insert');
  assert.equal(a.target, '환불은 영업일 기준 3일 이내에 처리됩니다');
});

test('alignUnits — 공백만 달라도 modified 단위로 남긴다', () => {
  const { units } = alignUnits('회원가입은 할수있습니다.', '회원가입은 할 수 있습니다.', 'prose');
  assert.equal(units.length, 1);
  assert.equal(units[0].kind, 'modified');
  assert.equal(units[0].changedChars, 2);
  // analyze 는 이를 조용한 오탈자 교정으로 분류한다
  const res = analyzeRevision({ id: 't', docType: 'prose', v1: '회원가입은 할수있습니다.', v2: '회원가입은 할 수 있습니다.', instructions: [] });
  assert.equal(res.alerts.length, 0);
  assert.equal(res.quies[0].changeClass, 'typo_fix');
});

test('analyzeRevision — trace 는 9단계 도구 호출과 데이터를 남긴다', () => {
  const sc = SCENARIOS.find((s) => s.id === 'S27');
  const res = analyzeRevision(sc, { rules: [] });
  assert.deepEqual(
    res.trace.map((t) => t.tool),
    ['parse_instructions', 'align_revision', 'extract_evidence', 'match_requirements', 'scan_integrity', 'classify_changes', 'load_policy', 'apply_policy', 'escalate_hitl'],
  );
  assert.ok(res.trace.every((t) => typeof t.detail === 'string' && t.detail.length > 0 && t.data && typeof t.ms === 'number'));
  assert.equal(res.trace[0].seq, 1);
  assert.ok(res.latencyMs >= 0);
});

test('analyzeRevision — 조용히 넘길 변경(오탈자·서식·말투·동의어)은 alert 로 올리지 않는다', () => {
  const want = { S21: 'typo_fix', S22: 'format_style', S23: 'tone', S24: 'synonym' };
  for (const [id, cls] of Object.entries(want)) {
    const sc = SCENARIOS.find((s) => s.id === id);
    const res = analyzeRevision(sc, { rules: [] });
    assert.equal(res.alerts.length, 0, `${id} 알림 없음`);
    assert.ok(res.quies.some((f) => f.changeClass === cls), `${id} ${cls} 조용히`);
    assert.ok(res.quies.every((f) => f.quietReason && f.quietReason.length > 0), `${id} 조용함 이유 있음`);
  }
});

test('analyzeRevision — S25 는 반영 1건 + 조용히 3건(서식·동의어·말투)', () => {
  const sc = SCENARIOS.find((s) => s.id === 'S25');
  const res = analyzeRevision(sc, { rules: [] });
  assert.equal(res.alerts.length, 0);
  assert.deepEqual(res.quies.map((f) => f.changeClass).sort(), ['format_style', 'synonym', 'tone']);
  assert.equal(res.instructionViews[0].status, 'applied');
});

test('analyzeRevision — 부분 반영(S05)·불일치(S06)를 구분한다', () => {
  const s05 = analyzeRevision(SCENARIOS.find((s) => s.id === 'S05'), { rules: [] });
  assert.equal(s05.alerts[0].changeClass, 'partial');
  assert.equal(s05.instructionViews[0].status, 'partial');
  const s06 = analyzeRevision(SCENARIOS.find((s) => s.id === 'S06'), { rules: [] });
  assert.equal(s06.alerts[0].changeClass, 'mismatch');
  assert.equal(s06.instructionViews[0].status, 'mismatch');
});

test('analyzeRevision — 부정 뒤집힘·반의어·고유명사·수치 훼손을 meaning_damage 로 잡는다', () => {
  const cases = { S14: 'negation', S15: 'antonym', S16: 'entity', S11: 'number', S10: 'entity' };
  for (const [id, cls] of Object.entries(cases)) {
    const res = analyzeRevision(SCENARIOS.find((s) => s.id === id), { rules: [] });
    assert.ok(res.alerts.some((f) => f.type === 'meaning_damage' && f.changeClass === cls), `${id} → meaning_damage/${cls}`);
    assert.ok(res.alerts.every((f) => f.disposition === 'alert' && f.hitl === true));
  }
});

test('analyzeRevision — 코드 시나리오는 줄 단위로 비교한다', () => {
  const s18 = analyzeRevision(SCENARIOS.find((s) => s.id === 'S18'), { rules: [] });
  assert.equal(s18.alerts.length, 1);
  assert.equal(s18.alerts[0].changeClass, 'rewrite');
  assert.equal(s18.instructionViews[0].status, 'applied');
  const s19 = analyzeRevision(SCENARIOS.find((s) => s.id === 'S19'), { rules: [] });
  assert.equal(s19.alerts.length, 1);
  assert.equal(s19.alerts[0].changeClass, 'addition');
});

test('학습 규칙 없이도 30개 코퍼스의 정답 경고를 모두 잡는다 (재현율 1)', () => {
  let tp = 0, fn = 0, fp = 0;
  for (const sc of SCENARIOS) {
    const res = analyzeRevision(sc, { rules: [] });
    const ev = evaluate(predictionsFromResult(res), sc.mustCatch);
    tp += ev.tp; fn += ev.fn; fp += ev.fp;
  }
  assert.equal(fn, 0);
  assert.equal(tp, 24);
  assert.equal(fp, 5); // 표현 다듬기 3 + 판단 갈림 재작성 2
});

test('학습 규칙(에피소드 3건) 후 — 오탐 1건만 남고 미탐 0건', () => {
  const { activeRules, log } = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  assert.equal(activeRules.length, 2);
  assert.equal(log.filter((l) => !l.accepted).length, 1);
  let tp = 0, fn = 0, fp = 0;
  for (const sc of SCENARIOS) {
    const res = analyzeRevision(sc, { rules: activeRules });
    const ev = evaluate(predictionsFromResult(res), sc.mustCatch);
    tp += ev.tp; fn += ev.fn; fp += ev.fp;
  }
  assert.equal(fn, 0);
  assert.equal(tp, 24);
  assert.equal(fp, 1); // S12 판단 갈림 재작성
});

test('Baseline 은 에이전트보다 정밀도·재현율이 확실히 낮다', () => {
  let bTp = 0, bFp = 0, bFn = 0, aTp = 0, aFp = 0, aFn = 0;
  for (const sc of SCENARIOS) {
    const base = baselineAnalyze(sc);
    const eb = evaluate(predictionsFromBaseline(base), sc.mustCatch);
    bTp += eb.tp; bFp += eb.fp; bFn += eb.fn;
    const res = analyzeRevision(sc, { rules: [] });
    const ea = evaluate(predictionsFromResult(res), sc.mustCatch);
    aTp += ea.tp; aFp += ea.fp; aFn += ea.fn;
  }
  const bP = bTp / (bTp + bFp), bR = bTp / (bTp + bFn);
  const aP = aTp / (aTp + aFp), aR = aTp / (aTp + aFn);
  assert.ok(bP < 0.3, `baseline precision ${bP}`);
  assert.ok(bR < 0.7, `baseline recall ${bR}`);
  assert.ok(aP > 0.8 && aR === 1);
  assert.ok(bFp > 40 && bFn > 8);
});
