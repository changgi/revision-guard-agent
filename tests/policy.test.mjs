import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes, nextRuleId } from '../engine/policy.js';
import { analyzeRevision, ruleMatches } from '../engine/guard.js';
import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import { evaluate, predictionsFromResult } from '../engine/evaluate.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const fpOf = (rules) => SCENARIOS.reduce((a, s) => a + evaluate(predictionsFromResult(analyzeRevision(s, { rules })), s.mustCatch).fp, 0);

test('nextRuleId — 기존 번호 다음으로', () => {
  assert.equal(nextRuleId([]), 'R-1');
  assert.equal(nextRuleId([{ id: 'R-1' }, { id: 'R-3' }]), 'R-4');
});

test('buildRuleCandidate — style_ok 는 분류 전체(paraphrase) 규칙으로', () => {
  const res = analyzeRevision(sc('S20'), { rules: [] });
  const f = res.alerts.find((x) => x.changeClass === 'paraphrase');
  const rule = buildRuleCandidate(f, 'style_ok', '표현 다듬기는 허용', 'S20', []);
  assert.equal(rule.scope.findingType, 'unsolicited_change');
  assert.equal(rule.scope.changeClass, 'paraphrase');
  assert.equal(rule.scope.exact, undefined);
  assert.equal(rule.effect, 'quiet');
  assert.equal(rule.status, 'pending');
});

test('buildRuleCandidate — this_only 는 그 시나리오·그 문장 한 곳에만', () => {
  const res = analyzeRevision(sc('S29'), { rules: [] });
  const f = res.alerts[0];
  const rule = buildRuleCandidate(f, 'this_only', '', 'S29', []);
  assert.equal(rule.scope.exact, true);
  assert.equal(rule.scope.scenarioId, 'S29');
  assert.ok(rule.scope.quoteSq.length > 0);
  assert.equal(ruleMatches(rule, f, 'S29'), true);
  assert.equal(ruleMatches(rule, f, 'S12'), false);
});

test('validateCandidate — 표현 다듬기 규칙: 오탐 3건 감소, 미탐 0건 → 통과', () => {
  const res = analyzeRevision(sc('S20'), { rules: [] });
  const f = res.alerts.find((x) => x.changeClass === 'paraphrase');
  const rule = buildRuleCandidate(f, 'style_ok', '', 'S20', []);
  const before = fpOf([]);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, true);
  assert.equal(v.fpBefore, before);
  assert.equal(v.fpAfter, before - 3);
  assert.equal(v.misses, 0);
  assert.equal(v.cases, 30);
  assert.equal(v.fpFixed.length, 3);
});

test('validateCandidate — 수치 훼손 경고를 넘기면 미탐 1건 → 차단', () => {
  const res = analyzeRevision(sc('S11'), { rules: [] });
  const f = res.alerts.find((x) => x.changeClass === 'number');
  const rule = buildRuleCandidate(f, 'this_only', '', 'S11', []);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, false);
  assert.equal(v.misses, 1);
  assert.equal(v.missList[0].scenarioId, 'S11');
  assert.match(v.reason, /미탐 1건/);
});

test('validateCandidate — 효과가 없는 규칙(format_ok 을 조용한 분류에)은 차단', () => {
  const res = analyzeRevision(sc('S20'), { rules: [] });
  const f = res.alerts[0];
  const rule = buildRuleCandidate(f, 'format_ok', '', 'S20', []);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, false);
  assert.equal(v.fpReduced, 0);
  assert.match(v.reason, /오탐 감소 없음/);
});

test('learnFromEpisodes — 2건 활성 · 1건 차단, 차단 규칙은 판단에 적용되지 않는다', () => {
  const { activeRules, log } = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  assert.equal(activeRules.length, 2);
  assert.deepEqual(activeRules.map((r) => r.id), ['R-1', 'R-2']);
  const blocked = log.find((l) => !l.accepted);
  assert.equal(blocked.rule.id, 'R-3');
  assert.equal(blocked.rule.status, 'blocked');
  assert.equal(blocked.validation.misses, 1);
  // 차단된 규칙은 activeRules 에 없다 → S11 경고가 그대로 살아 있다
  const s11 = analyzeRevision(sc('S11'), { rules: activeRules });
  assert.equal(s11.alerts.length, 1);
  assert.equal(s11.alerts[0].decision, 'pending');
  // 활성 규칙이 적용된 카드는 조용히 + 이유 표시
  const s30 = analyzeRevision(sc('S30'), { rules: activeRules });
  const q = s30.quies.find((f) => f.changeClass === 'paraphrase');
  assert.ok(q && q.ruleId === 'R-1' && /표현 다듬기/.test(q.quietReason));
});

test('결정성 — 같은 입력·같은 규칙이면 몇 번을 돌려도 같은 결과', () => {
  const a = analyzeRevision(sc('S27'), { rules: [] });
  const b = analyzeRevision(sc('S27'), { rules: [] });
  const strip = (r) => JSON.stringify({ f: r.findings, v: r.instructionViews, t: r.trace.map((x) => x.detail) });
  assert.equal(strip(a), strip(b));
  assert.deepEqual(a.summary, b.summary);
});
