// 단순 규칙 Baseline — "키워드 + 줄 단위 diff"만 쓰는 비교 대상
// 의도적으로 흔한 첫 구현을 그대로 둔다: 지시문의 낱말이 바뀐 줄에 있으면 반영, 없으면 누락.
// 문맥·의미·동의어·오탈자 구분이 없어 오탐이 많고, 삭제 지시·문장 일부 수정에서는 미탐이 난다.

import { nfc, squeeze, tokenize } from './text.js';

const STOP = new Set(['그리고', '그러나', '하지만', '또한', '해서', '하여', '대한', '위해', '있는', '있다', '한다', '됩니다', '주세요', '바꿔', '바꾸', '변경', '수정', '고쳐', '삭제', '추가', '넣어', '통일', '교체', '문장', '문단', '단어', '문구', '내용', '부분', '것을', '것은', '이것', '그것', '때문', '으로', '에서', '까지', '부터', '에게', '하는', '되는', '있게', '해주', '해줘']);

function keywordsOf(raw) {
  const out = new Set();
  const quoted = raw.match(/[「『“"]([^」』”"]+)[」』”"]/g) || [];
  for (const q of quoted) {
    const sq = squeeze(q);
    if (sq.length >= 2) out.add(sq);
    // 따옴표 안 낱말도 쪼개 넣는다
    for (const t of tokenize(q.replace(/[「『”"」』]/g, ''))) {
      const ts = squeeze(t);
      if (ts.length >= 2 && !STOP.has(ts)) out.add(ts);
    }
  }
  for (const t of tokenize(raw.replace(/[「『“"][^」』”"]+[」』”"]/g, ' '))) {
    const ts = squeeze(t);
    if (ts.length >= 2 && !STOP.has(ts) && !/^(삭제|추가|변경|수정|고쳐|바꿔|통일).*/.test(ts)) out.add(ts);
  }
  return [...out];
}

function splitLines(text) {
  return nfc(text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
}

function lineLcsDiff(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const changedNew = [], removed = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { removed.push(a[i]); i++; }
    else { changedNew.push(b[j]); j++; }
  }
  while (i < n) { removed.push(a[i]); i++; }
  while (j < m) { changedNew.push(b[j]); j++; }
  return { changedNew, removed };
}

/** @returns {{findings: Array, latencyMs: number}} findings 는 모두 alert(조용히 넘기는 구분 없음) */
export function baselineAnalyze(input) {
  const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const { v1 = '', v2 = '', instructions = [] } = input || {};
  const a = splitLines(v1), b = splitLines(v2);
  const { changedNew, removed } = lineLcsDiff(a, b);
  const kw = instructions.map((raw) => keywordsOf(raw));
  const findings = [];

  // 1) 누락: 지시의 키워드가 "새로 바뀐 줄"에 하나도 없으면 누락으로 본다
  instructions.forEach((raw, idx) => {
    const ks = kw[idx];
    if (!ks.length) return;
    const hit = changedNew.some((line) => {
      const sq = squeeze(line);
      return ks.some((k) => sq.includes(k));
    });
    if (!hit) {
      findings.push({
        type: 'omitted_edit', changeClass: 'keyword', instructionIndex: idx, severity: 'medium',
        title: '지시 키워드가 바뀐 줄에서 보이지 않음', detail: raw,
        quote: raw, text: raw + ' ' + (changedNew.join(' ') || ''),
      });
    }
  });

  // 2) 지시 밖 변경: 바뀐 줄에 어떤 지시 키워드도 없으면 무단 변경으로 본다
  changedNew.forEach((line) => {
    const sq = squeeze(line);
    const explained = kw.some((ks) => ks.some((k) => sq.includes(k)));
    if (!explained) {
      findings.push({
        type: 'unsolicited_change', changeClass: 'line', instructionIndex: null, severity: 'medium',
        title: '바뀐 줄에 지시 키워드가 없음', detail: line, quote: line, text: line,
      });
    }
  });
  // 3) 사라진 줄도 무단 삭제로 본다 (삭제 지시 여부를 구분하지 못한다)
  removed.forEach((line) => {
    const sq = squeeze(line);
    const explained = kw.some((ks) => ks.some((k) => sq.includes(k)));
    if (!explained) {
      findings.push({
        type: 'unsolicited_change', changeClass: 'line', instructionIndex: null, severity: 'medium',
        title: '지시 키워드 없이 사라진 줄', detail: line, quote: line, text: line,
      });
    }
  });

  const t1 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  return { findings, latencyMs: Math.round((t1 - t0) * 100) / 100 };
}
