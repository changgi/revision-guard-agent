// 거절 이유 → 규칙 → 과거 회귀시험 → 활성화 루프
// 사람이 경고를 거절하면 그 이유를 구조화된 규칙 후보로 만들고, 전체 벤치마크 코퍼스로 다시 돌려
// "오탐은 줄고 미탐은 0건"일 때만 활성화한다. 하나라도 놓치면 차단(blocked) 사유와 함께 남는다.

import { squeeze } from './text.js';
import { analyzeRevision } from './guard.js';
import { evaluate, predictionsFromResult } from './evaluate.js';
import { REJECT_REASONS } from './lexicon.js';

export function nextRuleId(existing) {
  const n = existing.reduce((mx, r) => {
    const m = /^R-(\d+)$/.exec(r.id || '');
    return m ? Math.max(mx, Number(m[1])) : mx;
  }, 0);
  return `R-${n + 1}`;
}

/** 거절한 경고 + 이유 → 규칙 후보 */
export function buildRuleCandidate(finding, reasonCode, reasonText, scenarioId, existingRules = []) {
  const reason = REJECT_REASONS.find((r) => r.code === reasonCode) || REJECT_REASONS[REJECT_REASONS.length - 1];
  let scope;
  if (reason.scope.exact) {
    scope = {
      exact: true, scenarioId, findingType: finding.type,
      changeClass: finding.changeClass, quoteSq: squeeze(finding.quote || ''),
    };
  } else {
    scope = { ...reason.scope };
    if (scope.severity) {
      scope.findingType = finding.type;
      scope.changeClass = finding.changeClass;
    }
  }
  return {
    id: nextRuleId(existingRules),
    reasonCode: reason.code,
    reasonText: (reasonText && reasonText.trim()) || reason.label,
    scope,
    effect: 'quiet',
    fromFinding: { scenarioId, findingId: finding.id, type: finding.type, changeClass: finding.changeClass, title: finding.title, quote: finding.quote },
    status: 'pending',
    createdAt: new Date().toISOString(),
    validation: null,
  };
}

/** 후보 규칙을 과거 벤치마크 코퍼스 전체에 적용해 보기 전/후를 비교한다 */
export function validateCandidate(candidate, scenarios, activeRules = []) {
  let tpBefore = 0, fpBefore = 0, fnBefore = 0, tpAfter = 0, fpAfter = 0, fnAfter = 0;
  const missList = [];
  const fpFixed = [];
  for (const sc of scenarios) {
    const before = analyzeRevision(sc, { rules: activeRules });
    const after = analyzeRevision(sc, { rules: [...activeRules, candidate] });
    const eb = evaluate(predictionsFromResult(before), sc.mustCatch);
    const ea = evaluate(predictionsFromResult(after), sc.mustCatch);
    tpBefore += eb.tp; fpBefore += eb.fp; fnBefore += eb.fn;
    tpAfter += ea.tp; fpAfter += ea.fp; fnAfter += ea.fn;
    for (const m of ea.misses) {
      missList.push({ scenarioId: sc.id, title: sc.title, type: m.type, note: m.note || '', match: m.match || '' });
    }
    const beforeFpKeys = new Set(eb.falsePositives.map((p) => p.id));
    for (const p of eb.falsePositives) {
      if (!ea.falsePositives.some((q) => q.id === p.id)) fpFixed.push({ scenarioId: sc.id, type: p.type, text: (p.text || '').slice(0, 90) });
    }
    void beforeFpKeys;
  }
  const misses = fnAfter;
  const passed = misses === 0 && fpAfter < fpBefore;
  const reason = passed
    ? `오탐 ${fpBefore - fpAfter}건 감소 · 미탐 0건`
    : misses > 0
      ? `미탐 ${misses}건 발생 — 규칙 차단`
      : '오탐 감소 없음 — 효과가 없어 차단';
  return {
    passed, misses, tpBefore, fpBefore, fnBefore, tpAfter, fpAfter, fnAfter,
    fpReduced: fpBefore - fpAfter, fpFixed, missList, reason,
    cases: scenarios.length,
  };
}

/**
 * 거절 에피소드 목록을 순서대로 학습한다.
 * episode: { scenarioId, reasonCode, reasonText, match: {changeClass?, quote?, type?, findingId?} }
 */
export function learnFromEpisodes(episodes, scenarios) {
  const active = [];
  const log = [];
  for (const ep of episodes) {
    const sc = scenarios.find((s) => s.id === ep.scenarioId);
    if (!sc) { log.push({ episode: ep, accepted: false, message: '시나리오를 찾지 못함' }); continue; }
    const res = analyzeRevision(sc, { rules: active });
    const sel = ep.match || {};
    const finding = res.alerts.find((f) =>
      (!sel.findingId || f.id === sel.findingId) &&
      (!sel.changeClass || f.changeClass === sel.changeClass) &&
      (!sel.type || f.type === sel.type) &&
      (!sel.quote || squeeze(f.quote).includes(squeeze(sel.quote)))
    );
    if (!finding) { log.push({ episode: ep, accepted: false, message: '거절 대상 경고가 없음' }); continue; }
    const candidate = buildRuleCandidate(finding, ep.reasonCode, ep.reasonText, sc.id, active);
    const validation = validateCandidate(candidate, scenarios, active);
    candidate.validation = validation;
    candidate.status = validation.passed ? 'active' : 'blocked';
    if (validation.passed) active.push(candidate);
    log.push({
      episode: ep, accepted: validation.passed, message: validation.reason,
      finding: { id: finding.id, type: finding.type, changeClass: finding.changeClass, title: finding.title, quote: finding.quote, severity: finding.severity },
      rule: candidate, validation,
    });
  }
  return { activeRules: active, log };
}
