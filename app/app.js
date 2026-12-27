// 수정 검수관 — 화면 애플리케이션 (의존성 0, 브라우저에서 바로 실행)
// 모든 판단은 engine/guard.js 를 브라우저 안에서 돌려 얻는다. 서버가 없어도 GitHub Pages 에서 그대로 동작한다.
// 학습 규칙과 사람의 결정은 localStorage 에만 저장한다.

import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import { analyzeRevision, VERSION } from '../engine/guard.js';
import { baselineAnalyze } from '../engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline } from '../engine/evaluate.js';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes } from '../engine/policy.js';
import { REJECT_REASONS, QUIET_REASONS } from '../engine/lexicon.js';
import { BENCHMARK } from '../reports/benchmark.js';
import { escapeHtml } from '../engine/text.js';

const LS_KEY = 'revision-guard-state-v1';
const $ = (sel, root = document) => root.querySelector(sel);
const esc = escapeHtml;

const CAT_LABEL = { omitted: '누락된 수정', unsolicited: '부탁 안 한 변경', meaning: '의미·수치 훼손', quiet: '조용히 넘길 변경', gray: '판단이 갈리는 변경', mixed: '복합' };
const CAT_ORDER = ['omitted', 'unsolicited', 'meaning', 'quiet', 'gray', 'mixed'];
const DOC_LABEL = { proposal: '제안서', notice: '공고·안내문', contract: '계약서', manuscript: '원고', code: '코드', report: '보고서' };
const TYPE_LABEL = { omitted_edit: '누락된 수정', unsolicited_change: '부탁 안 한 변경', meaning_damage: '의미·수치 훼손' };
const SEV_LABEL = { high: '높음', medium: '보통', low: '낮음' };
const CLASS_LABEL = {
  replace: '바꾸기', delete: '삭제', insert: '추가', partial: '부분 반영', mismatch: '다른 표현',
  number: '수치', negation: '부정 뒤집힘', antonym: '반의어', entity: '고유 표현',
  deletion: '문장 삭제', addition: '문장 추가', typo_fix: '오탈자 교정', format_style: '표기 서식',
  tone: '말투 통일', synonym: '허용 동의어', paraphrase: '표현 다듬기', rewrite: '다시 쓰기',
};
const STATUS_LABEL = { applied: '반영됨', omitted: '누락', partial: '부분 반영', mismatch: '다르게 반영', unresolved: '확인 필요' };
const STATUS_CHIP = { applied: 'ok', omitted: 'alert', partial: 'warn', mismatch: 'warn', unresolved: 'neutral' };

// ── 초기 상태: 스크립트 에피소드로 학습한 규칙(결정적)에서 시작한다 ──
function seed() {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const blocked = learned.log.filter((l) => l.rule && !l.accepted).map((l) => l.rule);
  return { active: learned.activeRules, blocked, decisions: [] };
}

const state = {
  active: [], blocked: [], decisions: [],
  selected: 'S27', last: null, step: 0, rejectOpen: null, lastValidation: null, playing: null, timer: null, view: 'analyze',
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.active) && Array.isArray(s.blocked)) {
        state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions || [];
        return;
      }
    }
  } catch { /* 저장본이 깨졌으면 초기 상태로 */ }
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ active: state.active, blocked: state.blocked, decisions: state.decisions })); } catch { /* 저장 불가 환경은 그냥 진행 */ }
}
function resetLearning() {
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
  state.lastValidation = null; state.rejectOpen = null;
  try { localStorage.removeItem(LS_KEY); } catch { /* noop */ }
  runSelected(); renderRules();
}

const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
const currentScenario = () => scenarioById(state.selected) || SCENARIOS[0];

// ────────────────────────────── 검수 화면 ──────────────────────────────

function renderScenarioList() {
  const box = $('#scenario-list');
  let html = '';
  for (const cat of CAT_ORDER) {
    const items = SCENARIOS.filter((s) => s.category === cat);
    if (!items.length) continue;
    html += `<div class="group">${esc(CAT_LABEL[cat])} · ${items.length}</div>`;
    for (const s of items) {
      html += `<button type="button" class="scenario-item" data-scenario="${esc(s.id)}" aria-pressed="${s.id === state.selected ? 'true' : 'false'}"><span class="sid">${esc(s.id)}</span>${esc(s.title)}</button>`;
    }
  }
  box.innerHTML = html;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  $('#scenario-count-note').textContent = `${SCENARIOS.length}개 시나리오 · 정답 경고 ${SCENARIOS.reduce((a, s) => a + s.mustCatch.length, 0)}건`;
}

function spansHtml(spans) {
  if (!spans || !spans.length) return '';
  return spans.map((s) => {
    if (s.op === 'eq') return esc(s.text);
    if (s.op === 'del') return `<span class="del">${esc(s.text)}</span>`;
    return `<span class="ins">${esc(s.text)}</span>`;
  }).join('');
}

function evidenceHtml(f) {
  const code = currentScenario().docType === 'code';
  const cls = `diff${code ? ' code' : ''}`;
  const e = f.evidence || {};
  const wholeBeforeAfter = ['format_style', 'tone', 'synonym', 'typo_fix'].includes(f.changeClass) && e.before != null && e.after != null;
  if (wholeBeforeAfter) {
    return `<div class="${cls}"><span class="del">${esc(e.before)}</span><br><span class="ins">${esc(e.after)}</span></div>`;
  }
  if (e.spans && e.spans.length && e.before != null) {
    return `<div class="${cls}"><span class="lbl">v1 (지운 글) → v2 (더한 글)</span>${spansHtml(e.spans)}</div>`;
  }
  if (f.type === 'omitted_edit') {
    if (e.quote) return `<div class="${cls}"><span class="lbl">수정본 v2에 남아 있는 글</span>${esc(e.quote)}</div>`;
    if (e.target) return `<div class="${cls}"><span class="lbl">추가되었어야 할 문구</span>${esc(e.target)}</div>`;
  }
  if (e.before && e.after) {
    return `<div class="${cls}"><span class="lbl">v1 → v2</span><span class="del">${esc(e.before)}</span> → <span class="ins">${esc(e.after)}</span></div>`;
  }
  if (e.before) return `<div class="${cls}"><span class="lbl">v1에서 통째로 빠진 글</span><span class="del">${esc(e.before)}</span></div>`;
  if (e.after) return `<div class="${cls}"><span class="lbl">v2에 새로 들어온 글</span><span class="ins">${esc(e.after)}</span></div>`;
  if (f.quote) return `<div class="${cls}"><span class="lbl">해당 글</span>${esc(f.quote)}</div>`;
  return '';
}

function decisionOf(scenarioId, findingId) {
  return state.decisions.find((d) => d.scenarioId === scenarioId && d.findingId === findingId && d.latest) || null;
}
function latestDecision(scenarioId, findingId) {
  for (let i = state.decisions.length - 1; i >= 0; i--) {
    const d = state.decisions[i];
    if (d.scenarioId === scenarioId && d.findingId === findingId) return d;
  }
  return null;
}

function findingCard(f, idx) {
  const sc = currentScenario();
  const dec = latestDecisionBeforeRule(sc.id, f.id) || latestDecision(sc.id, f.id);
  const isQuiet = f.disposition === 'quiet';
  const sevClass = isQuiet ? ' quiet-item' : (f.severity === 'high' ? '' : ` sev-${f.severity}`);
  const badge = isQuiet
    ? `<span class="chip quiet">조용히 통과</span>`
    : `<span class="chip alert">${esc(TYPE_LABEL[f.type] || f.type)}</span><span class="chip neutral">${esc(CLASS_LABEL[f.changeClass] || f.changeClass)}</span><span class="chip ${f.severity === 'high' ? 'alert' : f.severity === 'medium' ? 'warn' : 'quiet'}">위험 ${esc(SEV_LABEL[f.severity])}</span>`;
  let meta = [];
  if (f.instructionIndex != null) meta.push(`지시 ${f.instructionIndex + 1}`);
  if (isQuiet && f.quietReason) meta.push(f.quietReason);
  if (f.evidence && f.evidence.similarity != null && f.changeClass === 'paraphrase') meta.push(`유사도 ${Math.round(f.evidence.similarity * 100)}%`);
  let actions = '';
  if (!isQuiet) {
    const decided = dec && dec.decision === 'approve' ? dec : null;
    if (decided) {
      actions = `<div class="actions"><span class="chip ok">승인됨</span><span class="decision-tag">재수정 요청 목록에 담겼습니다</span></div>`;
    } else {
      const blockedNote = dec && dec.decision === 'reject' && dec.accepted === false ? `<span class="chip alert">거절했지만 규칙 차단됨 (${esc(dec.ruleId || '')})</span>` : '';
      actions = `<div class="actions">
        <button class="btn small primary" type="button" data-action="approve" data-fid="${esc(f.id)}">타당 · 재수정 요청</button>
        <button class="btn small danger" type="button" data-action="open-reject" data-fid="${esc(f.id)}">거절…</button>
        ${blockedNote}
      </div>`;
      if (state.rejectOpen === f.id) actions += rejectBoxHtml(f);
    }
  }
  const val = state.lastValidation && state.lastValidation.scenarioId === sc.id && state.lastValidation.findingId === f.id ? validationHtml(state.lastValidation) : '';
  return `<article class="finding${sevClass}" data-fid="${esc(f.id)}">
    <div class="finding-head">${badge}<span class="title">${esc(f.title)}</span></div>
    <p class="detail">${esc(f.detail)}</p>
    ${evidenceHtml(f)}
    ${meta.length ? `<div class="meta">${esc(meta.join(' · '))}</div>` : ''}
    ${actions}
    ${val}
  </article>`;
}

// 규칙이 생기기 전에 남긴 거절 기록(차단된 거절 등)도 카드에서 보여 주기 위한 조회
function latestDecisionBeforeRule(scenarioId, findingId) {
  let found = null;
  for (let i = state.decisions.length - 1; i >= 0; i--) {
    const d = state.decisions[i];
    if (d.scenarioId === scenarioId && d.findingId === findingId) { found = d; break; }
  }
  return found;
}

function rejectBoxHtml(f) {  // nextsast:ignore ULTRA-GOV-004 — reject*·approve* 함수명(단어 경계 없는 정규식 오탐)
  const options = REJECT_REASONS.map((r, i) => `<label class="reason-option">
      <input type="radio" name="reason-${esc(f.id)}" value="${esc(r.code)}" ${i === 0 ? 'checked' : ''} />
      <span><span class="rl">${esc(r.label)}</span><span class="rh">${esc(r.hint)}</span></span>
    </label>`).join('');
  return `<div class="reject-box" data-reject-for="${esc(f.id)}">
    <fieldset>
      <legend>왜 거절하나요? 이유가 규칙 후보가 됩니다</legend>
      ${options}
    </fieldset>
    <input type="text" placeholder="메모(선택) — 예: 우리 팀 말투로 다듬은 것" aria-label="거절 메모" />
    <div class="actions">
      <button class="btn small accent" type="button" data-action="submit-reject" data-fid="${esc(f.id)}">거절하고 회귀시험 돌리기</button>
      <button class="btn small ghost" type="button" data-action="cancel-reject">취소</button>
    </div>
  </div>`;
}

function validationHtml(v) {
  const val = v.validation;
  const pass = val.passed;
  const miss = val.missList && val.missList.length
    ? `<ul>${val.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} — ${esc(TYPE_LABEL[m.type] || m.type)} ${esc(m.note || m.match || '')}</li>`).join('')}</ul>` : '';
  const fixed = val.fpFixed && val.fpFixed.length
    ? `<ul>${val.fpFixed.slice(0, 4).map((x) => `<li>${esc(x.scenarioId)} ${esc((x.text || '').slice(0, 70))}</li>`).join('')}</ul>` : '';
  return `<div class="validation ${pass ? 'pass' : 'fail'}">
    <div class="vh"><span class="chip ${pass ? 'ok' : 'alert'}">${pass ? '규칙 활성화' : '규칙 차단'}</span> ${esc(v.rule.id)} · ${esc(v.rule.reasonText)}</div>
    <div class="vb">과거 ${val.cases}개 시나리오 회귀시험 — 오탐 <b>${val.fpBefore} → ${val.fpAfter}</b> (${val.fpReduced > 0 ? `-${val.fpReduced}` : '변화 없음'}) · 미탐 <b>${val.misses}</b> · ${esc(val.reason)}</div>
    ${miss}${fixed}
  </div>`;
}

function renderScenario() {
  const sc = currentScenario();
  const res = state.last && state.last.scenarioId === sc.id ? state.last : null;
  $('#sc-title').textContent = `${sc.id} · ${sc.title}`;
  $('#sc-meta').textContent = `${CAT_LABEL[sc.category]} · ${DOC_LABEL[sc.docType] || sc.docType} · 지시 ${sc.instructions.length}건 · v1 ${sc.v1.length}자 → v2 ${sc.v2.length}자`;
  const views = res ? res.instructionViews : null;
  const reqs = sc.instructions.length
    ? `<ul class="instr-list">${sc.instructions.map((raw, i) => {
        const v = views ? views[i] : null;
        const chip = v ? `<span class="chip ${STATUS_CHIP[v.status]}">${esc(STATUS_LABEL[v.status])}</span>` : '';
        const note = v && v.note ? `<span class="inote">${esc(v.note)}</span>` : '';
        return `<li><span class="iid">I${i + 1}</span><span class="raw">${esc(raw)}${note}</span><span>${chip}</span></li>`;
      }).join('')}</ul>`
    : `<p class="empty">이 시나리오에는 수정 지시가 없습니다 — 수정본만 검수합니다.</p>`;
  $('#sc-instructions').innerHTML = `<div class="panel-head" style="margin-bottom: 8px"><h3 style="font-size: 15px; font-family: var(--sans)">수정 지시 세트</h3></div>${reqs}`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#sc-docs').innerHTML = `
    <div class="doc${sc.docType === 'code' ? ' code' : ''}"><h4>원본 v1</h4><pre>${esc(sc.v1)}</pre></div>
    <div class="doc${sc.docType === 'code' ? ' code' : ''}"><h4>수정본 v2</h4><pre>${esc(sc.v2)}</pre></div>`;
}

function renderResult() {
  const root = $('#result-root');
  const res = state.last;
  if (!res) { root.innerHTML = ''; return; }
  const sc = currentScenario();
  const alerts = res.alerts.filter((f) => !(latestDecision(sc.id, f.id) && latestDecision(sc.id, f.id).decision === 'approve'));
  const approved = res.alerts.filter((f) => latestDecision(sc.id, f.id) && latestDecision(sc.id, f.id).decision === 'approve');
  const quiet = res.findings.filter((f) => f.disposition === 'quiet');
  const s = res.summary;
  const bar = `<div class="summary-bar" role="group" aria-label="검수 요약">
    <div class="cell"><div class="v">${s.instructions}</div><div class="k">수정 지시</div></div>
    <div class="cell"><div class="v">${s.applied}</div><div class="k">반영 확인</div></div>
    <div class="cell"><div class="v alert">${res.alerts.length}</div><div class="k">사람에게 묻는 경고</div></div>
    <div class="cell"><div class="v quiet">${s.quiet}</div><div class="k">조용히 넘긴 변경</div></div>
    <div class="cell"><div class="v">${s.rulesApplied}</div><div class="k">학습 규칙 적용</div></div>
  </div>`;
  const head = alerts.length
    ? `<div class="section-title">사람에게 묻는 경고 <span class="count">${alerts.length}건 — 높음 ${alerts.filter((f) => f.severity === 'high').length} · 보통 ${alerts.filter((f) => f.severity === 'medium').length} · 낮음 ${alerts.filter((f) => f.severity === 'low').length}</span></div>${alerts.map((f, i) => findingCard(f, i)).join('')}`
    : `<div class="panel" style="margin-top: 20px"><h3 style="font-size: 17px">알릴 것이 없습니다</h3><p class="hint" style="margin-top: 8px">명백한 누락·무단 변경·수치 훼손을 찾지 못했습니다. 조용히 넘긴 변경 ${quiet.length}건은 아래에 이유와 함께 기록했습니다.</p></div>`;
  const approvedHtml = approved.length
    ? `<div class="section-title">승인한 경고 <span class="count">${approved.length}건 — 재수정 요청 목록</span></div>${approved.map((f) => findingCard(f, 0)).join('')}` : '';
  const quietHtml = quiet.length
    ? `<div class="section-title">조용히 넘긴 변경 <span class="count">${quiet.length}건 — 이유가 적힌 것만</span></div>${quiet.map((f) => findingCard(f, 0)).join('')}` : '';
  root.innerHTML = bar + head + approvedHtml + quietHtml;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
}

function runSelected() {
  const sc = currentScenario();
  state.last = analyzeRevision(sc, { rules: state.active });
  state.step = 0; state.rejectOpen = null;
  renderScenarioList(); renderScenario(); renderResult(); renderReplay(); updateHeroStats();
}

function approveFinding(fid) {  // nextsast:ignore ULTRA-GOV-004 — reject*·approve* 함수명(단어 경계 없는 정규식 오탐)
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  state.decisions.push({ scenarioId: sc.id, findingId: fid, type: f.type, title: f.title, decision: 'approve', at: new Date().toISOString() });
  save(); renderResult(); renderRules();
}

function submitReject(fid) {
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  const box = document.querySelector(`[data-reject-for="${fid}"]`);
  if (!box) return;
  const picked = box.querySelector('input[type="radio"]:checked');
  const reasonCode = picked ? picked.value : 'this_only';
  const memo = (box.querySelector('input[type="text"]') || {}).value || '';
  const existing = [...state.active, ...state.blocked];
  const candidate = buildRuleCandidate(f, reasonCode, memo, sc.id, existing);
  const validation = validateCandidate(candidate, SCENARIOS, state.active);
  candidate.validation = validation;
  candidate.status = validation.passed ? 'active' : 'blocked';
  state.decisions.push({
    scenarioId: sc.id, findingId: fid, type: f.type, title: f.title, decision: 'reject',
    reasonCode: candidate.reasonCode, reasonText: candidate.reasonText, ruleId: candidate.id, accepted: validation.passed, at: new Date().toISOString(),
  });
  if (validation.passed) state.active.push(candidate); else state.blocked.push(candidate);
  state.lastValidation = { scenarioId: sc.id, findingId: fid, rule: candidate, validation };
  state.rejectOpen = null;
  save();
  state.last = analyzeRevision(sc, { rules: state.active });
  renderScenario(); renderResult(); renderRules(); renderReplay();
  const vbox = document.querySelector(`[data-fid="${fid}"] .validation`) || document.querySelector('.validation');
  if (vbox && vbox.scrollIntoView) vbox.scrollIntoView({ block: 'nearest' });
}

// ────────────────────────────── 재생 화면 ──────────────────────────────

function renderReplay() {
  if (!state.last) return;
  const res = state.last;
  const sc = currentScenario();
  $('#replay-scenario-note').textContent = `${sc.id} · ${sc.title} — 도구 호출 ${res.trace.length}단계 · 총 ${res.latencyMs}ms · 경고 ${res.alerts.length} · 조용히 ${res.quies.length}`;
  const list = $('#timeline-list');
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ list.innerHTML = res.trace.map((t, i) => `<button type="button" class="tl-step" role="listitem" data-step="${i}" aria-current="${i === state.step ? 'step' : 'false'}">
      <span class="tl-num">${String(t.seq).padStart(2, '0')}</span>
      <span><span class="tl-tool">${esc(t.tool)}</span><br><span class="tl-detail">${esc(t.detail)}</span></span>
      <span class="tl-ms">${esc(String(t.ms))}ms</span>
    </button>`).join('');
  const scrub = $('#replay-scrub');
  scrub.max = String(res.trace.length - 1);
  scrub.value = String(state.step);
  $('#replay-pos').textContent = `${state.step + 1} / ${res.trace.length}`;
  const t = res.trace[state.step];
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#replay-stage').innerHTML = `
    <div class="stage-step">단계 ${String(t.seq).padStart(2, '0')} · ${esc(t.tool)} · ${esc(String(t.ms))}ms</div>
    <h3>${esc(t.label)}</h3>
    <p class="stage-detail">${esc(t.detail)}</p>
    <pre>${esc(JSON.stringify(t.data, null, 2))}</pre>`;
}

function setStep(i) {
  if (!state.last) return;
  const n = state.last.trace.length;
  state.step = Math.max(0, Math.min(n - 1, i));
  renderReplay();
}

function stopPlay() {
  if (state.timer) { clearInterval(state.timer); state.timer = null; }
  state.playing = false;
  const btn = $('#replay-play');
  if (btn) btn.textContent = '재생';
}
function startPlay() {
  if (!state.last) return;
  if (state.playing) { stopPlay(); return; }
  state.playing = true;
  $('#replay-play').textContent = '멈춤';
  if (state.step >= state.last.trace.length - 1) state.step = 0;
  renderReplay();
  state.timer = setInterval(() => {
    if (state.step >= state.last.trace.length - 1) { stopPlay(); return; }
    state.step += 1;
    renderReplay();
  }, 900);
}

// ────────────────────────────── 규칙 화면 ──────────────────────────────

function scopeDesc(scope) {
  if (!scope) return '';
  if (scope.exact) {
    return `이 변경 한 곳에만 · 시나리오 ${scope.scenarioId} · ${TYPE_LABEL[scope.findingType] || scope.findingType || ''} / ${CLASS_LABEL[scope.changeClass] || scope.changeClass || ''}`;
  }
  const parts = [];
  if (scope.findingType) parts.push(`유형 ${TYPE_LABEL[scope.findingType] || scope.findingType}`);
  if (scope.changeClass) parts.push(`분류 ${CLASS_LABEL[scope.changeClass] || scope.changeClass}`);
  if (scope.severity) parts.push(`위험도 ${SEV_LABEL[scope.severity] || scope.severity}`);
  if (scope.instructionIndex != null) parts.push(`지시 ${scope.instructionIndex + 1}`);
  return parts.join(' · ') || '전체';
}

function ruleCard(r) {
  const v = r.validation;
  const stats = v ? `<div class="rule-stats">
      <span>시험한 시나리오 <b>${v.cases}</b></span>
      <span>오탐 <b>${v.fpBefore} → ${v.fpAfter}</b></span>
      <span>미탐 <b>${v.misses}</b></span>
      <span>${v.passed ? '판정 통과' : '판정 차단'}</span>
    </div>` : '';
  const cls = r.status === 'blocked' ? 'alert' : 'ok';
  const from = r.fromFinding ? `출처 ${esc(r.fromFinding.scenarioId)} · ${esc(r.fromFinding.title || '')}` : '';
  const missList = v && v.missList && v.missList.length
    ? `<div class="vb" style="margin-top: 8px"><b>차단 사유 — 놓치게 되는 정답 경고</b><ul>${v.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} · ${esc(TYPE_LABEL[m.type] || m.type)} ${esc(m.note || m.match || '')}</li>`).join('')}</ul></div>` : '';
  const fixed = v && v.fpFixed && v.fpFixed.length
    ? `<div class="vb" style="margin-top: 8px"><b>조용히 내려간 오탐</b><ul>${v.fpFixed.slice(0, 5).map((x) => `<li>${esc(x.scenarioId)} ${esc((x.text || '').slice(0, 80))}</li>`).join('')}</ul></div>` : '';
  return `<article class="rule">
    <div class="rule-head"><span class="rule-id">${esc(r.id)}</span><span class="chip ${cls}">${r.status === 'blocked' ? '차단됨' : '활성'}</span><strong>${esc(r.reasonText)}</strong></div>
    <div class="rule-scope">규칙 범위 — ${esc(scopeDesc(r.scope))}</div>
    <div class="why">${from}</div>
    ${stats}${missList}${fixed}
  </article>`;
}

function renderRules() {
  $('#active-count').textContent = `${state.active.length}건`;
  $('#blocked-count').textContent = `${state.blocked.length}건`;
  $('#active-rules').innerHTML = state.active.length ? state.active.map(ruleCard).join('') : `<p class="empty">활성 규칙이 없습니다.</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  $('#blocked-rules').innerHTML = state.blocked.length ? state.blocked.map(ruleCard).join('') : `<p class="empty">차단된 후보가 없습니다.</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  const eps = BENCHMARK.learning.episodes;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#learning-log').innerHTML = eps.map((e) => `<article class="rule">
      <div class="rule-head"><span class="rule-id">${esc(e.scenarioId)}</span><span class="chip ${e.accepted ? 'ok' : 'alert'}">${e.accepted ? '규칙 활성화' : '규칙 차단'}</span><span class="chip neutral">${esc(REJECT_REASONS.find((r) => r.code === e.reasonCode)?.label || e.reasonCode)}</span>${e.ruleId ? `<span class="rule-id">${esc(e.ruleId)}</span>` : ''}<strong>${esc(e.message)}</strong></div>
      <p class="why">${esc(e.why)}</p>
    </article>`).join('');
  const ds = state.decisions.slice().reverse();
  $('#decision-count').textContent = `${state.decisions.length}건`;
  $('#decision-log').innerHTML = ds.length  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
    ? ds.map((d) => `<article class="rule"><div class="rule-head"><span class="rule-id">${esc(d.scenarioId)}</span><span class="chip ${d.decision === 'approve' ? 'ok' : d.accepted === false ? 'alert' : 'warn'}">${d.decision === 'approve' ? '승인' : d.accepted === false ? '거절 · 규칙 차단' : '거절 · 규칙 활성'}</span><strong>${esc(d.title || '')}</strong>${d.ruleId ? `<span class="rule-id">${esc(d.ruleId)}</span>` : ''}</div><p class="why">${esc(d.reasonText || '')} · ${esc((d.at || '').slice(0, 19).replace('T', ' '))}</p></article>`).join('')
    : `<p class="empty">아직 사람이 내린 결정이 없습니다. 검수 화면에서 경고를 승인하거나 거절해 보세요.</p>`;
}

// ────────────────────────────── 벤치마크 화면 ──────────────────────────────

function pct(x) { return `${(x * 100).toFixed(1)}%`; }

function renderBench() {
  const b = BENCHMARK;
  const s = b.systems;
  const sys = [s.baseline, s.agentBase, s.agentLearned];
  const names = { baseline: '단순 Baseline (키워드·줄 diff)', 'agent-base': '에이전트 · 기본 규칙', 'agent-learned': '에이전트 · 학습 규칙 후' };
  $('#bench-note').textContent = `코퍼스 ${b.corpus.scenarios}개 시나리오 · 정답 경고 ${b.corpus.mustCatch}건 · 시스템마다 ${b.repeat}회 반복(총 ${b.repeat * b.corpus.scenarios}회/시스템) · ${(b.generatedAt || '').slice(0, 10)} 실측`;
  const rows = sys.map((x) => `<tr class="${x.name === 'agent-learned' ? 'best' : ''}">
      <td><b>${esc(names[x.name])}</b></td>
      <td class="num">${x.precision.toFixed(3)}</td><td class="num">${x.recall.toFixed(3)}</td><td class="num"><b>${x.f1.toFixed(3)}</b></td>
      <td class="num">${x.tp}</td><td class="num">${x.fp}</td><td class="num">${x.fn}</td>
      <td class="num">${pct(x.falseAlarmRate)}</td><td class="num">${x.latencyMs.median}</td><td class="num">${x.latencyMs.p95}</td>
    </tr>`).join('');
  const bar = (label, value, cls) => `<div class="bar-row"><span>${esc(label)}</span><span class="bar-track"><span class="bar-fill ${cls}" style="display:block;width:${Math.round(value * 100)}%"></span></span><span class="bv">${value.toFixed(3)}</span></div>`;
  const runs = s.agentLearned.perRun.map((r, i) => `<tr><td class="num">${i + 1}</td><td class="num">${r.precision.toFixed(3)}</td><td class="num">${r.recall.toFixed(3)}</td><td class="num">${r.f1.toFixed(3)}</td><td class="num">${r.tp}</td><td class="num">${r.fp}</td><td class="num">${r.fn}</td><td class="num">${r.meanLatencyMs}</td></tr>`).join('');
  const perRows = b.corpus.scenarios ? [] : null;
  void perRows;
  const ps = (sysName, i) => { const x = s[sysName].perScenario[i]; return `${x.fp}/${x.fn}`; };
  const tableRows = SCENARIOS.map((sc, i) => {
    const cat = CAT_LABEL[sc.category] || sc.category;
    const a = s.agentLearned.perScenario[i];
    const mark = a.fp || a.fn ? ' style="background: var(--warn-soft)"' : '';
    return `<tr${mark}><td class="num">${esc(sc.id)}</td><td class="wrap">${esc(sc.title)}</td><td>${esc(cat)}</td><td class="num">${ps('baseline', i)}</td><td class="num">${ps('agentBase', i)}</td><td class="num">${ps('agentLearned', i)}</td></tr>`;
  }).join('');
  const learnRows = b.learning.episodes.map((e) => `<tr><td class="num">${esc(e.scenarioId)}</td><td>${esc(REJECT_REASONS.find((r) => r.code === e.reasonCode)?.label || e.reasonCode)}</td><td>${e.accepted ? '활성화 ' + esc(e.ruleId || '') : '차단 ' + esc(e.ruleId || '')}</td><td class="wrap">${esc(e.message)}</td></tr>`).join('');
  const catChips = Object.entries(b.corpus.byCategory).map(([k, v]) => `<span class="chip neutral">${esc(CAT_LABEL[k] || k)} ${v}</span>`).join(' ');
  const docChips = Object.entries(b.corpus.byDocType).map(([k, v]) => `<span class="chip neutral">${esc(DOC_LABEL[k] || k)} ${v}</span>`).join(' ');
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#bench-root').innerHTML = `
    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">세 시스템 비교 — 같은 30개 시나리오, 같은 채점</h2><span class="note">오알람률 = 오탐 / 전체 알림</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>시스템</th><th class="num">정밀도</th><th class="num">재현율</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">오알람률</th><th class="num">지연 중앙(ms)</th><th class="num">p95(ms)</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="bars" style="margin-top: 20px">
        ${bar(names.baseline, s.baseline.f1, 'b1')}
        ${bar(names.agentBase, s.agentBase.f1, 'b2')}
        ${bar(names.agentLearned, s.agentLearned.f1, 'b3')}
      </div>
      <div class="legend"><span><i style="background: var(--accent)"></i>Baseline F1</span><span><i style="background: var(--warn)"></i>에이전트 기본 F1</span><span><i style="background: var(--ok)"></i>에이전트 학습 후 F1</span></div>
      <p class="hint" style="margin-top: 12px">기본 규칙만으로도 누락·무단 변경·수치 훼손 ${s.agentBase.tp}건을 모두 잡고(재현율 ${s.agentBase.recall.toFixed(2)}), 남은 오탐 ${s.agentBase.fp}건은 사람이 거절한 두 사유가 규칙이 되어 ${s.agentLearned.fp}건으로 줄었습니다. Baseline은 삭제·추가·부분 반영을 이해하지 못해 놓침 ${s.baseline.fn}건과 오탐 ${s.baseline.fp}건이 남습니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">코퍼스 구성</h2><span class="note">정답 경고 ${b.corpus.mustCatch}건 · 조용히 넘길 메모 ${b.corpus.benignNotes}건 · 판단 갈림 ${b.corpus.grayNotes}건</span></div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap">${catChips}</div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">${docChips}</div>
      <p class="hint" style="margin-top: 12px">정답 경고(mustCatch)는 지시 누락·부분 반영·요청과 다른 수정·부탁 안 한 변경(삭제·추가·재작성·코드)·수치 훼손·부정/반의어/고유명사 변경입니다. 그 밖의 경고는 모두 오탐(FP)으로 셉니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">다회 반복 — 에이전트(학습 후) ${b.repeat}회</h2><span class="note">지연 평균 ${s.agentLearned.latencyMs.mean}ms ± ${s.agentLearned.latencyMs.sd}ms · 범위 ${s.agentLearned.latencyMs.min}–${s.agentLearned.latencyMs.max}ms</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">회차</th><th class="num">정밀도</th><th class="num">재현율</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">시나리오 평균 지연(ms)</th></tr></thead>
        <tbody>${runs}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">판단은 결정적이라 정밀도·재현율은 회차마다 같습니다. 지연만 회차마다 달라집니다. Baseline 지연 중앙 ${s.baseline.latencyMs.median}ms(±${s.baseline.latencyMs.sd}) — 에이전트는 약 ${Math.round(s.agentLearned.latencyMs.median / Math.max(0.001, s.baseline.latencyMs.median))}배 더 걸리지만 그래도 1ms 아래입니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">시나리오별 오탐/미탐 (FP/FN)</h2><span class="note">노란 줄 = 학습 후에도 남은 오탐 1건(판단 갈림 재작성)</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">ID</th><th>시나리오</th><th>분류</th><th class="num">Baseline</th><th class="num">에이전트 기본</th><th class="num">에이전트 학습 후</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">거절 → 규칙 → 회귀시험 기록</h2><span class="note">스크립트 에피소드 ${b.repeat}회 반복에서 매번 같은 결과</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">출처</th><th>거절 사유</th><th>판정</th><th>회귀시험 결과</th></tr></thead>
        <tbody>${learnRows}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">세 번째 거절은 수치 훼손 경고를 넘기려 한 시도입니다. 그대로 규칙이 되면 시나리오 S11의 정답 경고(기간 30일→60일)를 놓치게 되어 미탐 1건으로 차단됩니다.</p>
    </div>`;
}

// ────────────────────────────── 공통 ──────────────────────────────

function updateHeroStats() {
  const s = BENCHMARK.systems;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#hero-stats').innerHTML = `
    <div class="cell"><div class="v">${s.agentLearned.f1.toFixed(3)}</div><div class="k">에이전트 F1 (학습 규칙 후)</div></div>
    <div class="cell"><div class="v">${s.baseline.f1.toFixed(3)}</div><div class="k">단순 Baseline F1</div></div>
    <div class="cell"><div class="v">${s.agentLearned.tp} / ${BENCHMARK.corpus.mustCatch}</div><div class="k">정답 경고 재현 (미탐 ${s.agentLearned.fn})</div></div>
    <div class="cell"><div class="v">${BENCHMARK.repeat}회</div><div class="k">반복 실측 · 시나리오 ${BENCHMARK.corpus.scenarios}개</div></div>`;
}

function showView(name) {
  const views = ['analyze', 'replay', 'rules', 'benchmark', 'how'];
  if (!views.includes(name)) name = 'analyze';
  state.view = name;
  for (const v of views) {
    const sec = document.getElementById(`view-${v}`);
    if (sec) sec.hidden = v !== name;
  }
  document.querySelectorAll('[data-view-link]').forEach((a) => {
    if (a.dataset.viewLink === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (name === 'replay') renderReplay();
  if (name === 'rules') renderRules();
  if (name === 'benchmark') renderBench();
  if (name !== 'replay') stopPlay();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function onRoute() {
  const h = (location.hash || '#analyze').replace('#', '');
  showView(h);
}

// ────────────────────────────── 이벤트 연결 ──────────────────────────────

function bindEvents() {
  $('#scenario-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-scenario]');
    if (!btn) return;
    state.selected = btn.dataset.scenario;
    state.last = null; state.lastValidation = null; state.rejectOpen = null;
    renderScenarioList(); renderScenario();
    $('#result-root').innerHTML = `<div class="panel" style="margin-top: 20px"><p class="hint">시나리오를 골랐습니다. <b>검수 실행</b>을 누르면 지시 세트와 수정본을 대조합니다.</p></div>`;
  });
  $('#run-btn').addEventListener('click', () => { runSelected(); });
  $('#reset-state-btn').addEventListener('click', () => { resetLearning(); });
  $('#rules-reset-btn').addEventListener('click', () => { resetLearning(); });

  $('#result-root').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'approve') approveFinding(btn.dataset.fid);
    else if (action === 'open-reject') { state.rejectOpen = btn.dataset.fid; renderResult(); }
    else if (action === 'cancel-reject') { state.rejectOpen = null; renderResult(); }
    else if (action === 'submit-reject') submitReject(btn.dataset.fid);
  });

  $('#timeline-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    stopPlay();
    setStep(Number(btn.dataset.step));
  });
  $('#replay-scrub').addEventListener('input', (e) => { stopPlay(); setStep(Number(e.target.value)); });
  $('#replay-play').addEventListener('click', startPlay);
  $('#replay-prev').addEventListener('click', () => { stopPlay(); setStep(state.step - 1); });
  $('#replay-next').addEventListener('click', () => { stopPlay(); setStep(state.step + 1); });

  window.addEventListener('hashchange', onRoute);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.rejectOpen) { state.rejectOpen = null; renderResult(); }
  });
}

function init() {
  loadSaved();
  bindEvents();
  updateHeroStats();
  renderScenarioList();
  const sc = currentScenario();
  state.last = analyzeRevision(sc, { rules: state.active });
  state.step = 0;
  renderScenario();
  renderResult();
  renderRules();
  renderBench();
  renderReplay();
  onRoute();
  window.__RG_READY__ = { version: VERSION, scenarios: SCENARIOS.length, activeRules: state.active.length };
}

init();
