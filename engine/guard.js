// 수정 검수관 — 검수 에이전트 핵심 (브라우저·Node 공용, 의존성 0)
// 지시 세트와 v1 → v2 수정본을 대조해 ① 누락된 수정 ② 부탁 안 한 변경 ③ 의미·수치 훼손을 찾고,
// "조용히 넘길 일"과 "사람에게 물을 일"을 가른 뒤 판단 과정 전체를 trace 로 남긴다.

import {
  nfc, squeeze, similarity, fuzzyContains, splitSentences, tokenize, normalizeFormat,
  extractNumbers, multisetDiff, countPhrase, charDiff, diffSummary,
  negationSignature, entityTokens, setDiff,
} from './text.js';
import { SYNONYM_PAIRS, TONE_PAIRS, ANTONYM_PAIRS, QUIET_REASONS } from './lexicon.js';

export const VERSION = '1.0.0';

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const round = (x) => Math.round(x * 100) / 100;
const clip = (s, n = 90) => {
  const t = nfc(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

// ────────────────────────────── 지시문 해석 ──────────────────────────────

const QUOTE_RE = /[「『“"]([^」』”"]+)[」』”"]/g;
const SQUOTE_RE = /'([^']+)'/g;

function quotedSpans(raw) {
  const out = [];
  let m;
  QUOTE_RE.lastIndex = 0;
  while ((m = QUOTE_RE.exec(raw)) !== null) {
    out.push({ text: m[1].trim(), index: m.index, len: m[0].length });
  }
  if (!out.length) {
    SQUOTE_RE.lastIndex = 0;
    while ((m = SQUOTE_RE.exec(raw)) !== null) {
      out.push({ text: m[1].trim(), index: m.index, len: m[0].length });
    }
  }
  return out;
}

function stripVerbTail(s) {
  let t = nfc(s).trim();
  t = t.replace(/\s*(?:으로|로)?\s*(?:바꿔|바꾸|바뀐|변경|수정|고쳐|고치|교체|치환|통일|대체)\s*(?:해|하|주|줘|세요|주세요|합니다|주십시오|겠습니다|시고|고)?\s*(?:주세요|주십시오|주시기\s*바랍니다)?\s*[.!?]?\s*$/, '');
  t = t.replace(/^(?:으로|로)\s*/, '');
  t = t.replace(/^[을를]\s*/, '');
  t = t.replace(/\s*(?:으로|로)\s*$/, '');
  t = t.replace(/[.!?。\s]+$/, '');
  return t.trim();
}

function resolveSource(src, v1Sq) {
  const s = nfc(src).trim();
  const sq = squeeze(s);
  if (!sq) return s;
  if (v1Sq.includes(sq)) return s;
  const words = s.split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const cand = words.slice(i).join(' ');
    if (v1Sq.includes(squeeze(cand))) return cand;
  }
  // 낱말 끝에 붙은 조사(을/를/은/는/이/가)를 떼어 본다
  const stripped = s.replace(/(?:을|를|은|는|이|가)$/, '');
  if (stripped !== s && v1Sq.includes(squeeze(stripped))) return stripped;
  return s;
}

export function parseInstruction(rawIn, index, v1 = '', v2 = '') {
  const raw = nfc(rawIn).trim();
  const v1Sq = squeeze(v1), v2Sq = squeeze(v2);
  const id = `I${index + 1}`;
  const base = { id, index, raw, type: 'general', source: null, target: null, note: '' };
  const quotes = quotedSpans(raw);
  const bare = raw.replace(QUOTE_RE, ' 「」 ').replace(SQUOTE_RE, ' ‘ ’ ');

  const arrow = raw.match(/^\s*(.+?)\s*(?:→|->|=>|⟶)\s*(.+?)\s*$/);
  if (arrow) {
    const src = resolveSource(stripVerbTail(arrow[1].replace(/^[「『“"]|[」』”"]$/g, '')), v1Sq);
    const tgt = stripVerbTail(arrow[2].replace(/^[「『“"]|[」』”"]$/g, ''));
    return { ...base, type: 'replace', source: src, target: tgt };
  }

  const isDelete = /(삭제|지워|지우|제거|없애|빼\s*주|빼\s*줘|빼\s*주세요)/.test(bare);
  const isAdd = /(추가|넣어|넣어\s*주|삽입|덧붙)/.test(bare);
  const isReplace = /(바꿔|바꾸|변경|수정|고쳐|고치|교체|치환|통일|대체)/.test(bare);

  // ── 삭제
  if (isDelete) {
    let src = quotes.length ? quotes[0].text : null;
    if (!src) {
      const m = bare.match(/^(.+?)(?:을|를)?\s*(?:삭제|제거|빼|지워|없애)/);
      if (m) src = m[1].replace(/[「」‘’]/g, '').trim();
    }
    if (src) return { ...base, type: 'delete', source: resolveSource(src, v1Sq) };
    return { ...base, note: '삭제 대상을 해석하지 못함' };
  }

  // ── 추가
  if (isAdd) {
    let tgt = quotes.length ? quotes[0].text : null;
    if (!tgt) {
      const m = bare.match(/(.+?)(?:을|를)?\s*(?:추가|넣어|삽입|덧붙)/);
      if (m) tgt = m[1].replace(/[「」‘’]/g, '').trim();
    }
    if (tgt) return { ...base, type: 'insert', target: tgt.replace(/[.!?。\s]+$/, '') };
    return { ...base, note: '추가할 문구를 해석하지 못함' };
  }

  // ── 바꾸기
  if (isReplace) {
    if (quotes.length >= 2) {
      return {
        ...base, type: 'replace',
        source: resolveSource(quotes[0].text, v1Sq),
        target: stripVerbTail(quotes[1].text),
      };
    }
    if (quotes.length === 1) {
      const q = quotes[0];
      const before = raw.slice(0, q.index).trim();
      const after = raw.slice(q.index + q.len).trim();
      // 따옴표가 바꿀 말: "5,000만 원을 「4,800만 원」으로 바꿔"
      if (/(?:을|를)\s*$/.test(before) && /^(?:[을를]\s*)?(?:으로|로)?/.test(after)) {
        const src = before.replace(/(?:을|를)\s*$/, '').trim();
        return { ...base, type: 'replace', source: resolveSource(src, v1Sq), target: stripVerbTail(q.text) };
      }
      // 따옴표가 원래 말: "「3개월」을 6개월로 바꿔"
      const mAfter = after.match(/^[을를]?\s*([\s\S]+?)\s*(?:으로|로)\s*(?:바꿔|바꾸|변경|수정|고쳐|고치|교체|치환|통일|대체)/);
      if (mAfter && mAfter[1].trim()) {
        return { ...base, type: 'replace', source: resolveSource(q.text, v1Sq), target: stripVerbTail(mAfter[1]) };
      }
    }
    // 따옴표 없는 "A을 B로 바꿔"
    const m = bare.match(/^(.+?)(?:을|를)\s*([^\s].*?)\s*(?:으로|로)\s*(?:바꿔|바꾸|변경|수정|고쳐|고치|교체|치환|통일|대체)/);
    if (m) {
      return { ...base, type: 'replace', source: resolveSource(m[1].replace(/[「」‘’]/g, '').trim(), v1Sq), target: stripVerbTail(m[2]) };
    }
  }

  return { ...base, note: '구조화하지 못해 일반 지시로 처리' };
}

// ────────────────────────────── 정렬(diff) ──────────────────────────────

function lcsPairs(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** 빈 구간 안에서 비슷한 끼리 순서를 지켜 짝짓는다 (문장이 고쳐진 경우) */
function pairGap(aUnits, bUnits, minSim = 0.34) {
  const n = aUnits.length, m = bUnits.length;
  if (!n || !m) return [];
  const sim = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => similarity(aUnits[i], bUnits[j])));
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const take = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(false));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let best = Math.max(dp[i - 1][j], dp[i][j - 1]);
      let t = false;
      if (sim[i - 1][j - 1] >= minSim && dp[i - 1][j - 1] + sim[i - 1][j - 1] > best) {
        best = dp[i - 1][j - 1] + sim[i - 1][j - 1]; t = true;
      }
      dp[i][j] = best; take[i][j] = t;
    }
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (take[i][j]) { pairs.push([i - 1, j - 1]); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return pairs.reverse();
}

/** v1·v2 문장(코드는 줄)을 맞춰 바뀐 단위 목록을 만든다 */
export function alignUnits(v1, v2, docType = 'prose') {
  const a = splitSentences(v1, docType);
  const b = splitSentences(v2, docType);
  const aSq = a.map(squeeze), bSq = b.map(squeeze);
  const anchors = lcsPairs(aSq, bSq);
  const units = [];
  let ai = 0, bi = 0;
  const flushGap = (aEnd, bEnd) => {
    if (ai >= aEnd && bi >= bEnd) return;
    if (ai >= aEnd) {
      for (let j = bi; j < bEnd; j++) units.push(makeUnit('inserted', null, b[j], null, null));
    } else if (bi >= bEnd) {
      for (let i = ai; i < aEnd; i++) units.push(makeUnit('deleted', a[i], null, null, null));
    } else {
      const gapA = a.slice(ai, aEnd), gapB = b.slice(bi, bEnd);
      const pairs = pairGap(gapA, gapB);
      const usedA = new Set(), usedB = new Set();
      for (const [x, y] of pairs) { usedA.add(x); usedB.add(y); }
      let prevA = -1, prevB = -1;
      const emit = (u) => { if (u) units.push(u); };
      // 순서를 지키며 짝·삭제·추가를 풀어 놓는다
      let p = 0;
      const events = [];
      for (const [x, y] of pairs) events.push({ k: 'm', x, y });
      for (let x = 0; x < gapA.length; x++) if (!usedA.has(x)) events.push({ k: 'd', x, y: -1 });
      for (let y = 0; y < gapB.length; y++) if (!usedB.has(y)) events.push({ k: 'i', x: -1, y });
      events.sort((e1, e2) => (e1.k === 'm' ? (e1.y + e1.x) : e1.k === 'd' ? e1.x * 2 : e1.y * 2 + 0.5) - (e2.k === 'm' ? (e2.y + e2.x) : e2.k === 'd' ? e2.x * 2 : e2.y * 2 + 0.5));
      for (const e of events) {
        if (e.k === 'm') {
          const before = gapA[e.x], after = gapB[e.y];
          const spans = charDiff(before, after);
          const ds = diffSummary(spans);
          emit(makeUnit('modified', before, after, spans, ds));
        } else if (e.k === 'd') emit(makeUnit('deleted', gapA[e.x], null, null, null));
        else emit(makeUnit('inserted', null, gapB[e.y], null, null));
      }
    }
  };
  for (const [ax, by] of anchors) {
    flushGap(ax, by);
    // 공백·문장부호만 달라도 "바뀜"으로 남긴다 — 조용히 교정인지 보여 주려면 필요하다
    if (a[ax] !== b[by]) {
      const spans = charDiff(a[ax], b[by]);
      const ds = diffSummary(spans);
      units.push(makeUnit('modified', a[ax], b[by], spans, ds));
    }
    ai = ax + 1; bi = by + 1;
  }
  flushGap(a.length, b.length);
  // 순번 부여
  units.forEach((u, i) => { u.id = `C${i + 1}`; });
  return { units, v1Units: a, v2Units: b };
}

function makeUnit(kind, before, after, spans, ds) {
  return {
    id: '',
    kind,
    before: before ?? null,
    after: after ?? null,
    spans: spans || null,
    removed: ds ? ds.removed : (kind === 'deleted' ? before : ''),
    added: ds ? ds.added : (kind === 'inserted' ? after : ''),
    changedChars: ds ? ds.changedChars : (kind === 'deleted' ? (before || '').length : (after || '').length),
    explainedBy: [],
    numberFlagged: false,
  };
}

// ─────────────────────────── 의미 판별 보조 ───────────────────────────

const SYN_MAP = new Map();
{
  let n = 0;
  for (const [a, b] of SYNONYM_PAIRS) {
    const id = SYN_MAP.get(a) || SYN_MAP.get(b) || '§' + n++;
    SYN_MAP.set(a, id); SYN_MAP.set(b, id);
  }
}
const SYN_KEYS = [...SYN_MAP.keys()].sort((a, b) => b.length - a.length);
const SAFE_SUFFIX = new Set(['', '은', '는', '이', '가', '을', '를', '에', '의', '로', '으로', '와', '과', '도', '만',
  '에서', '부터', '까지', '에게', '합니다', '하다', '한다', '할', '해', '하고', '하며', '한', '된', '됩니다', '되어',
  '하는', '입니다', '이다', '적으로', '적인', '적', '였습니다', '했다', '였다', '될', '되는', '되고', '시', '했던']);
const PARTICLE_CANON = { '을': '를', '이': '가', '은': '는', '과': '와', '으로': '로' };
function canonWord(w) {
  for (const k of SYN_KEYS) {
    if (!w.startsWith(k)) continue;
    const rest = w.slice(k.length);
    if (!SAFE_SUFFIX.has(rest)) continue;
    const part = PARTICLE_CANON[rest] || rest;
    return SYN_MAP.get(k) + part;
  }
  return PARTICLE_CANON[w] || w;
}
function synonymCanon(s) {
  const toks = nfc(s).match(/[가-힣A-Za-z0-9]+/g) || [];
  return toks.map(canonWord).join('|');
}

const TONE_MAP = new Map();
TONE_PAIRS.forEach(([a, b]) => { TONE_MAP.set(a, a); TONE_MAP.set(b, a); });
const TONE_KEYS = [...TONE_MAP.keys()].sort((x, y) => y.length - x.length);
function toneCanon(s) {
  let t = nfc(s);
  for (const k of TONE_KEYS) if (t.includes(k)) t = t.split(k).join(TONE_MAP.get(k));
  return t;
}

function antonymHit(before, after) {
  for (const [a, b] of ANTONYM_PAIRS) {
    // "가능"이 "불가능" 안에 든 경우를 피한다
    const has = (t, w) => {
      if (w === '가능') return /(^|[^불])가능/.test(t);
      return t.includes(w);
    };
    const aB = has(before, a), bB = has(before, b), aA = has(after, a), bA = has(after, b);
    if ((aB && !bB && bA && !aA) || (bB && !aB && aA && !bA)) return [a, b];
  }
  return null;
}

// ─────────────────────────────── 메인 ───────────────────────────────

export function analyzeRevision(input, opts = {}) {
  const started = now();
  const { v1 = '', v2 = '', instructions = [], docType = 'prose', id = 'adhoc', title = '' } = input || {};
  const rules = (opts.rules || []).filter((r) => r && r.status !== 'blocked');
  const trace = [];
  let seq = 0;
  const step = (tool, label, detail, data, ms) => {
    trace.push({ seq: ++seq, tool, label, detail, data, ms: round(ms || 0) });
  };

  // 1) 지시 해석
  {
    const t = now();
    var reqs = instructions.map((raw, i) => parseInstruction(raw, i, v1, v2));
    const c = { replace: 0, delete: 0, insert: 0, general: 0 };
    reqs.forEach((r) => c[r.type]++);
    const parts = [c.replace && `바꾸기 ${c.replace}`, c.delete && `삭제 ${c.delete}`, c.insert && `추가 ${c.insert}`, c.general && `일반 ${c.general}`].filter(Boolean).join(' · ');
    step('parse_instructions', '지시 세트 구조화', `지시 ${reqs.length}건 — ${parts || '없음'}`, {
      requirements: reqs.map((r) => ({ id: r.id, type: r.type, source: r.source, target: r.target, note: r.note || '' })),
    }, now() - t);
  }

  // 2) 문장 정렬
  const tAlign = now();
  const { units, v1Units, v2Units } = alignUnits(v1, v2, docType);
  const v2Sq = squeeze(v2), v1Sq = squeeze(v1);
  {
    const c = { modified: 0, deleted: 0, inserted: 0 };
    units.forEach((u) => c[u.kind]++);
    step('align_revision', 'v1 → v2 문장 정렬', `문장 ${v1Units.length} → ${v2Units.length} · 바뀐 곳 ${units.length} (수정 ${c.modified} · 삭제 ${c.deleted} · 추가 ${c.inserted})`, {
      units: units.map((u) => ({ id: u.id, kind: u.kind, before: clip(u.before, 80) || null, after: clip(u.after, 60) || null })),
    }, now() - tAlign);
  }

  // 3) 증거 추출 (글자 차이)
  {
    const t = now();
    const ev = units.filter((u) => u.kind === 'modified').map((u) => ({
      id: u.id, removed: u.removed, added: u.added, changedChars: u.changedChars,
      spans: (u.spans || []).map((s) => ({ op: s.op, text: clip(s.text, 60) })),
    }));
    step('extract_evidence', '바뀐 곳마다 글자 단위 차이 추출', `수정된 문장 ${ev.length}곳에서 지워진 글자·더한 글자를 뽑음`, { diffs: ev }, now() - t);
  }

  // 4) 지시별 반영 여부
  const findings = [];
  const instructionViews = [];
  let findingSeq = 0;
  const addFinding = (f) => {
    f.id = `F-${String(++findingSeq).padStart(2, '0')}`;
    if (f.disposition === undefined) f.disposition = 'alert';
    if (f.decision === undefined) f.decision = f.disposition === 'alert' ? 'pending' : null;
    f.ruleId = f.ruleId || null;
    f.quietReason = f.quietReason || null;
    findings.push(f);
    return f;
  };
  const explain = (unit, reqId) => { if (unit && !unit.explainedBy.includes(reqId)) unit.explainedBy.push(reqId); };
  const sentenceWith = (sv, phrase) => sv.find((s) => squeeze(s).includes(phrase)) || '';

  {
    const t = now();
    for (const r of reqs) {
      const view = { id: r.id, index: r.index, raw: r.raw, type: r.type, source: r.source, target: r.target, status: 'applied', note: '', findingId: null };
      if (r.type === 'replace') {
        const srcSq = squeeze(r.source), tgtSq = squeeze(r.target);
        if (!srcSq || !r.target) { view.status = 'unresolved'; view.note = r.note || '지시를 해석하지 못함'; instructionViews.push(view); continue; }
        if (!v1Sq.includes(srcSq)) { view.status = 'unresolved'; view.note = '원문에서 지시 대상을 찾지 못함'; instructionViews.push(view); continue; }
        const tgtCoversSrc = tgtSq.includes(srcSq) && tgtSq.length > srcSq.length;
        const remaining = countPhrase(v2Sq.split(tgtSq).join(''), srcSq);
        const v1Count = countPhrase(v1Sq, srcSq);
        let appliedUnit = null, variantUnit = null;
        for (const u of units) {
          if (u.kind !== 'modified') continue;
          const bSq = squeeze(u.before), aSq = squeeze(u.after);
          if (!bSq.includes(srcSq)) continue;
          const entering = aSq.includes(tgtSq) || fuzzyContains(u.after, r.target, 0.86);
          const afterHasSrc = aSq.includes(srcSq) && !(tgtCoversSrc && entering);
          if (entering && !afterHasSrc && !appliedUnit) appliedUnit = u;
          else if (!entering && !aSq.includes(srcSq) && !variantUnit) variantUnit = u;
        }
        if (appliedUnit) {
          explain(appliedUnit, r.id);
          if (remaining === 0) { view.status = 'applied'; view.note = `「${r.source}」→「${r.target}」 확인`; }
          else {
            const quote = sentenceWith(v2Units, srcSq);
            view.status = 'partial'; view.note = `일부만 반영 — 「${r.source}」가 ${remaining}곳 남음`;
            const f = addFinding({
              type: 'omitted_edit', changeClass: 'partial', instructionIndex: r.index, severity: 'medium',
              title: '요청한 수정이 일부만 반영됨',
              detail: `「${r.source}」를 「${r.target}」로 바꿔 달라고 했지만 ${v1Count}곳 중 ${remaining}곳이 그대로 남았습니다.`,
              quote, evidence: { quote, source: r.source, target: r.target }, hitl: true,
            });
            view.findingId = f.id;
          }
        } else if (variantUnit) {
          explain(variantUnit, r.id);
          const simT = similarity(variantUnit.added || variantUnit.after, r.target);
          if (simT >= 0.78 || fuzzyContains(variantUnit.after, r.target, 0.86)) {
            view.status = 'applied'; view.note = `표현은 조금 다르지만 「${r.target}」 취지로 반영됨`;
          } else {
            view.status = 'mismatch'; view.note = '요청한 표현과 다른 말로 바뀜';
            const f = addFinding({
              type: 'omitted_edit', changeClass: 'mismatch', instructionIndex: r.index,
              severity: /[0-9]/.test(r.target) ? 'high' : 'medium',
              title: '요청과 다르게 수정됨',
              detail: `「${r.target}」로 바꿔 달라고 했는데 실제로는 다른 표현으로 바뀌었습니다.`,
              quote: variantUnit.after, evidence: { before: variantUnit.before, after: variantUnit.after, source: r.source, target: r.target }, hitl: true,
            });
            view.findingId = f.id;
          }
        } else if (remaining === 0) {
          // 문장째 사라졌으면 삭제로 처리 — 삭제가 지시 밖이면 아래 분류에서 따로 잡힌다
          const delUnit = units.find((u) => u.kind === 'deleted' && squeeze(u.before).includes(srcSq));
          if (delUnit) { explain(delUnit, r.id); view.status = 'applied'; view.note = '해당 문장이 삭제되어 반영됨'; }
          else { view.status = 'applied'; view.note = `「${r.target}」 확인`; }
        } else {
          // 원문에 그대로 남았다 → 누락
          const quote = sentenceWith(v2Units, srcSq);
          view.status = 'omitted'; view.note = `「${r.source}」가 그대로 남아 있음`;
          const f = addFinding({
            type: 'omitted_edit', changeClass: r.type, instructionIndex: r.index,
            severity: /[0-9]/.test(r.source) || /[0-9]/.test(r.target) ? 'high' : 'medium',
            title: '요청한 수정이 빠졌습니다',
            detail: `「${r.source}」를 「${r.target}」로 바꿔 달라고 했는데 수정본에 「${r.source}」가 그대로 남아 있습니다.`,
            quote, evidence: { quote, source: r.source, target: r.target }, hitl: true,
          });
          view.findingId = f.id;
        }
      } else if (r.type === 'delete') {
        const srcSq = squeeze(r.source);
        if (!srcSq || !v1Sq.includes(srcSq)) { view.status = 'unresolved'; view.note = '원문에서 삭제 대상을 찾지 못함'; instructionViews.push(view); continue; }
        const remaining = countPhrase(v2Sq, srcSq);
        if (remaining > 0) {
          const quote = sentenceWith(v2Units, srcSq);
          view.status = 'omitted'; view.note = '삭제 요청한 문장이 그대로 남아 있음';
          const f = addFinding({
            type: 'omitted_edit', changeClass: 'delete', instructionIndex: r.index, severity: 'high',
            title: '삭제 요청이 반영되지 않았습니다',
            detail: '삭제해 달라고 한 문장이 수정본에 그대로 남아 있습니다.',
            quote, evidence: { quote, source: r.source }, hitl: true,
          });
          view.findingId = f.id;
        } else {
          const hit = units.find((u) => (u.kind === 'deleted' || u.kind === 'modified') && squeeze(u.before || '').includes(srcSq));
          explain(hit, r.id);
          view.status = 'applied'; view.note = '삭제 확인';
        }
      } else if (r.type === 'insert') {
        const tgt = r.target || '';
        const tgtSq = squeeze(tgt);
        let hit = null;
        for (const u of units) {
          if (u.kind === 'inserted' && fuzzyContains(u.after, tgt, 0.9)) { hit = u; break; }
          if (u.kind === 'modified' && (fuzzyContains(u.added || '', tgt, 0.9) || fuzzyContains(u.after, tgt, 0.92))) { hit = u; break; }
        }
        if (hit) { explain(hit, r.id); view.status = 'applied'; view.note = '추가 확인'; }
        else {
          view.status = 'omitted'; view.note = '추가 요청한 문구가 없음';
          const f = addFinding({
            type: 'omitted_edit', changeClass: 'insert', instructionIndex: r.index, severity: 'medium',
            title: '요청한 문구 추가가 빠졌습니다',
            detail: `추가해 달라고 한 문구가 수정본에 보이지 않습니다: 「${clip(tgt, 60)}」`,
            quote: tgt, evidence: { quote: tgt, target: tgt }, hitl: true,
          });
          view.findingId = f.id;
        }
      } else {
        view.status = 'unresolved'; view.note = r.note || '구조화하지 못한 지시 — 사람이 직접 확인';
      }
      instructionViews.push(view);
    }
    const c = { applied: 0, omitted: 0, partial: 0, mismatch: 0, unresolved: 0 };
    instructionViews.forEach((v) => c[v.status]++);
    step('match_requirements', '지시별 반영 여부 대조', `반영 ${c.applied} · 누락 ${c.omitted} · 부분 ${c.partial} · 불일치 ${c.mismatch}${c.unresolved ? ` · 확인필요 ${c.unresolved}` : ''}`, {
      instructions: instructionViews.map((v) => ({ id: v.id, status: v.status, note: v.note, findingId: v.findingId })),
    }, now() - t);
  }

  // 5) 수치 무결성 — 바뀐 문장에서 지시 없이 달라진 수치를 찾는다
  {
    const t = now();
    const authRemoved = new Set(), authAdded = new Set();
    for (const r of reqs) {
      if (r.type === 'replace') {
        extractNumbers(r.source || '').forEach((x) => authRemoved.add(x));
        extractNumbers(r.target || '').forEach((x) => authAdded.add(x));
      } else if (r.type === 'delete') extractNumbers(r.source || '').forEach((x) => authRemoved.add(x));
      else if (r.type === 'insert') extractNumbers(r.target || '').forEach((x) => authAdded.add(x));
    }
    const flagged = [];
    for (const u of units) {
      if (u.kind !== 'modified') continue;
      const { removed, added } = multisetDiff(extractNumbers(u.before), extractNumbers(u.after));
      const badRemoved = removed.filter((x) => !authRemoved.has(x));
      const badAdded = added.filter((x) => !authAdded.has(x));
      if (badRemoved.length || badAdded.length) {
        u.numberFlagged = true;
        flagged.push({ unit: u.id, removed: badRemoved, added: badAdded });
        const parts = [];
        if (badRemoved.length) parts.push(`사라진 수치 ${badRemoved.join(', ')}`);
        if (badAdded.length) parts.push(`새 수치 ${badAdded.join(', ')}`);
        addFinding({
          type: 'meaning_damage', changeClass: 'number', instructionIndex: null, severity: 'high',
          title: '지시 없이 수치가 바뀌었습니다',
          detail: `${parts.join(' / ')} — 요청에 없던 숫자 변경입니다.`,
          quote: u.after, evidence: { before: u.before, after: u.after, spans: u.spans, numbers: { removed: badRemoved, added: badAdded } }, hitl: true,
        });
      }
    }
    step('scan_integrity', '수치 무결성 대조', `수치가 바뀐 문장 ${flagged.length}곳` + (flagged.length ? ` — ${flagged.map((f) => [...f.removed, ...f.added].join(', ')).join(' / ')}` : ''), { flagged }, now() - t);
  }

  // 6) 지시 밖 변경 분류 (Quiet vs Alert)
  {
    const t = now();
    for (const u of units) {
      if (u.explainedBy.length) continue;
      if (u.numberFlagged) continue;
      if (u.kind === 'deleted') {
        addFinding({
          type: 'unsolicited_change', changeClass: 'deletion', instructionIndex: null, severity: 'medium',
          title: '요청하지 않은 문장 삭제',
          detail: '지시 목록에 없던 문장이 통째로 빠졌습니다.',
          quote: u.before, evidence: { before: u.before }, hitl: true,
        });
        continue;
      }
      if (u.kind === 'inserted') {
        addFinding({
          type: 'unsolicited_change', changeClass: 'addition', instructionIndex: null, severity: 'medium',
          title: '요청하지 않은 문장 추가',
          detail: '지시 목록에 없던 문장이 새로 들어갔습니다.',
          quote: u.after, evidence: { after: u.after }, hitl: true,
        });
        continue;
      }
      const before = u.before, after = u.after;
      const negChanged = negationSignature(before) !== negationSignature(after);
      const ent = setDiff(entityTokens(before), entityTokens(after));
      const ant = antonymHit(before, after);
      if (negChanged) {
        addFinding({
          type: 'meaning_damage', changeClass: 'negation', instructionIndex: null, severity: 'high',
          title: '부정·긍정이 뒤집혔습니다',
          detail: '문장의 부정 표현(않·없·못 등)이 지시 없이 달라져 뜻이 바뀔 수 있습니다.',
          quote: after, evidence: { before, after, spans: u.spans }, hitl: true,
        });
        continue;
      }
      if (ant) {
        addFinding({
          type: 'meaning_damage', changeClass: 'antonym', instructionIndex: null, severity: 'high',
          title: '반대 뜻의 낱말로 바뀌었습니다',
          detail: `「${ant[0]}」↔「${ant[1]}」처럼 뜻이 뒤집히는 말로 바뀌었습니다.`,
          quote: after, evidence: { before, after, spans: u.spans }, hitl: true,
        });
        continue;
      }
      if (ent.onlyA.length || ent.onlyB.length) {
        addFinding({
          type: 'meaning_damage', changeClass: 'entity', instructionIndex: null, severity: 'high',
          title: '고유 표현이 지시 없이 바뀌었습니다',
          detail: `따옴표 말·영문 이름·법인명이 달라졌습니다: ${[...ent.onlyA, ...ent.onlyB].map((x) => x.replace(/^[qac]:/, '')).join(', ')}`,
          quote: after, evidence: { before, after, spans: u.spans }, hitl: true,
        });
        continue;
      }
      // 코드는 공백 정리만 조용히 넘긴다
      if (docType === 'code') {
        if (squeeze(before) === squeeze(after)) {
          addFinding({
            type: 'unsolicited_change', changeClass: 'typo_fix', instructionIndex: null, severity: 'low',
            title: '공백·들여쓰기 정리', detail: '코드 내용이 아니라 공백만 바뀌었습니다.',
            quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
            quietReason: '공백·들여쓰기만 달라짐 — 내용 변화 없음', hitl: false,
          });
        } else {
          addFinding({
            type: 'unsolicited_change', changeClass: 'rewrite', instructionIndex: null, severity: 'medium',
            title: '요청하지 않은 코드 변경',
            detail: '지시 목록에 없는 코드 줄이 바뀌었습니다. 동작이 달라질 수 있습니다.',
            quote: after, evidence: { before, after, spans: u.spans }, hitl: true,
          });
        }
        continue;
      }
      const cs = u.changedChars;
      if (squeeze(before) === squeeze(after)) {
        addFinding({
          type: 'unsolicited_change', changeClass: 'typo_fix', instructionIndex: null, severity: 'low',
          title: '띄어쓰기·문장부호 교정', detail: '공백·문장부호만 바뀌었습니다.',
          quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
          quietReason: QUIET_REASONS.typo_fix, hitl: false,
        });
      } else if (squeeze(normalizeFormat(before)) === squeeze(normalizeFormat(after))) {
        addFinding({
          type: 'unsolicited_change', changeClass: 'format_style', instructionIndex: null, severity: 'low',
          title: '날짜·단위 표기 정리', detail: '날짜 형식·쉼표·목록 기호 등 표기만 바뀌었습니다.',
          quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
          quietReason: QUIET_REASONS.format_style, hitl: false,
        });
      } else if (squeeze(toneCanon(before)) === squeeze(toneCanon(after))) {
        addFinding({
          type: 'unsolicited_change', changeClass: 'tone', instructionIndex: null, severity: 'low',
          title: '말투(종결 어미) 통일', detail: '내용 낱말은 그대로이고 끝맺음만 바뀌었습니다.',
          quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
          quietReason: QUIET_REASONS.tone, hitl: false,
        });
      } else if (synonymCanon(before) === synonymCanon(after)) {
        addFinding({
          type: 'unsolicited_change', changeClass: 'synonym', instructionIndex: null, severity: 'low',
          title: '허용 동의어 치환', detail: '뜻이 같은 낱말로 바뀌었습니다.',
          quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
          quietReason: QUIET_REASONS.synonym, hitl: false,
        });
      } else if (cs <= 2) {
        addFinding({
          type: 'unsolicited_change', changeClass: 'typo_fix', instructionIndex: null, severity: 'low',
          title: '오탈자 교정', detail: `글자 ${cs}개가 바뀌었습니다 — 뜻은 그대로입니다.`,
          quote: after, evidence: { before, after, spans: u.spans }, disposition: 'quiet',
          quietReason: QUIET_REASONS.typo_fix, hitl: false,
        });
      } else {
        const sim = similarity(before, after);
        if (sim >= 0.6) {
          addFinding({
            type: 'unsolicited_change', changeClass: 'paraphrase', instructionIndex: null, severity: 'low',
            title: '표현 다듬기(말바꿈)',
            detail: '같은 뜻을 다르게 쓴 것으로 보이지만 요청에 없던 말바꿈입니다. 허용할지 정해 주세요 — 거절하면 규칙으로 배웁니다.',
            quote: after, evidence: { before, after, spans: u.spans, similarity: Math.round(sim * 100) / 100 }, hitl: true,
          });
        } else {
          addFinding({
            type: 'unsolicited_change', changeClass: 'rewrite', instructionIndex: null, severity: 'medium',
            title: '요청하지 않은 문장 다시 쓰기',
            detail: '지시 목록에 없던 내용 변경입니다. 뜻이 달라졌을 수 있습니다.',
            quote: after, evidence: { before, after, spans: u.spans, similarity: Math.round(sim * 100) / 100 }, hitl: true,
          });
        }
      }
    }
    const c = {};
    findings.forEach((f) => { c[f.changeClass] = (c[f.changeClass] || 0) + 1; });
    const quiet = findings.filter((f) => f.disposition === 'quiet').length;
    step('classify_changes', '지시 밖 변경 분류 — 조용히 넘길 것 / 사람에게 물을 것',
      `변경 ${findings.length}건 분류 — 조용히 ${quiet} · 알림 후보 ${findings.length - quiet} (${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(' · ')})`,
      { classes: c }, now() - t);
  }

  // 7) 정책(규칙) 불러오기
  {
    const t = now();
    step('load_policy', '기본 규칙 · 학습 규칙 불러오기',
      `기본 조용 규칙 4종(오탈자·서식·말투·동의어) · 학습 규칙 ${rules.length}건`,
      { activeRules: rules.map((r) => ({ id: r.id, reason: r.reasonText, scope: r.scope })) }, now() - t);
  }

  // 8) 정책 적용
  {
    const t = now();
    const hits = [];
    for (const f of findings) {
      if (f.disposition !== 'alert') continue;
      for (const rule of rules) {
        if (!ruleMatches(rule, f, id)) continue;
        f.disposition = 'quiet';
        f.ruleId = rule.id;
        f.hitl = false;
        f.quietReason = `학습 규칙 ${rule.id} — ${rule.reasonText}`;
        hits.push({ findingId: f.id, ruleId: rule.id, reason: rule.reasonText, title: f.title });
        break;
      }
    }
    const quiet = findings.filter((f) => f.disposition === 'quiet').length;
    step('apply_policy', '규칙 적용', `규칙 적용 ${hits.length}건 — 조용히 ${quiet} · 알림 ${findings.length - quiet}`, { hits }, now() - t);
  }

  // 9) HITL 승인 요청
  const alerts = findings.filter((f) => f.disposition === 'alert');
  const quies = findings.filter((f) => f.disposition === 'quiet');
  {
    const t = now();
    const sev = { high: 0, medium: 0, low: 0 };
    alerts.forEach((f) => sev[f.severity]++);
    step('escalate_hitl', '사람 승인 요청(HITL)', alerts.length
      ? `승인 요청 ${alerts.length}건 — 높음 ${sev.high} · 보통 ${sev.medium} · 낮음 ${sev.low}`
      : '알림 없음 — 조용히 통과', { pending: alerts.map((f) => ({ id: f.id, title: f.title, severity: f.severity })) }, now() - t);
  }

  const totalMs = now() - started;
  const statuses = instructionViews.reduce((acc, v) => { acc[v.status] = (acc[v.status] || 0) + 1; return acc; }, {});
  return {
    version: VERSION,
    scenarioId: id,
    title,
    docType,
    instructionViews,
    findings,
    alerts,
    quies,
    summary: {
      instructions: reqs.length,
      applied: statuses.applied || 0,
      omitted: (statuses.omitted || 0) + (statuses.partial || 0) + (statuses.mismatch || 0),
      unresolved: statuses.unresolved || 0,
      changedUnits: units.length,
      alerts: alerts.length,
      quiet: quies.length,
      high: alerts.filter((f) => f.severity === 'high').length,
      rulesApplied: findings.filter((f) => f.ruleId).length,
    },
    trace,
    latencyMs: round(totalMs),
  };
}

// ───────────────────────────── 정책 매칭 ─────────────────────────────

export function ruleMatches(rule, finding, scenarioId) {
  const s = rule.scope || {};
  if (s.scenarioId && s.scenarioId !== scenarioId) return false;
  if (s.exact) {
    if (s.findingType && s.findingType !== finding.type) return false;
    if (s.quoteSq && squeeze(finding.quote || '') !== s.quoteSq) return false;
    return true;
  }
  if (s.findingType && s.findingType !== finding.type) return false;
  if (s.changeClass && s.changeClass !== finding.changeClass) return false;
  if (s.severity && s.severity !== finding.severity) return false;
  if (s.instructionIndex != null && s.instructionIndex !== finding.instructionIndex) return false;
  return true;
}
