// 수정 검수관 — 텍스트 도구 (브라우저·Node 공용, 의존성 0)
// 문장 자르기 · 유사도 · 글자 단위 차이 · 수치/부정/날짜 추출

export function nfc(s) {
  return (s == null ? '' : String(s)).normalize('NFC');
}

const PUNCT_SQUEEZE = /[\s\u00a0\u3000]+|[「」『』"'“”‘’()\[\]{}<>《》〈〉·•,，、;；:：.!?。！？…~\-–—_/\\|]/g;

/** 공백·문장부호를 걷어낸 비교용 형태 */
export function squeeze(s) {
  return nfc(s).toLowerCase().replace(PUNCT_SQUEEZE, '');
}

export function levenshtein(a, b) {
  const x = nfc(a), y = nfc(b);
  if (x === y) return 0;
  const m = x.length, n = y.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1);
    cur[0] = i;
    const cx = x.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = cx === y.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[n];
}

/** 0..1 — 공백·부호를 걷어낸 글자 편집 거리 기반 유사도 */
export function similarity(a, b) {
  const x = squeeze(a), y = squeeze(b);
  if (!x && !y) return 1;
  if (!x || !y) return 0;
  const d = levenshtein(x, y);
  return 1 - d / Math.max(x.length, y.length);
}

/** b(바늘)이 a(건초) 안에 (거의) 그대로 들어 있나 — 부분 문자열 또는 창 유사도 */
export function fuzzyContains(haystack, needle, minSim = 0.88) {
  const h = squeeze(haystack), n = squeeze(needle);
  if (!n) return false;
  if (h.includes(n)) return true;
  if (n.length < 4 || h.length < n.length - 2) return false;
  for (let len = Math.max(1, n.length - 2); len <= n.length + 2 && len <= h.length; len++) {
    for (let i = 0; i + len <= h.length; i++) {
      const w = h.slice(i, i + len);
      const d = levenshtein(w, n);
      if (1 - d / Math.max(len, n.length) >= minSim) return true;
    }
  }
  return false;
}

/** 문장 분리 — 마침표 뒤에 공백/끝이 올 때만 자른다(4.5%, 제1조. 같은 숫자 보호) */
export function splitSentences(text, docType = 'prose') {
  const src = nfc(text).replace(/\r\n?/g, '\n');
  if (docType === 'code') {
    return src.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim().length > 0);
  }
  const out = [];
  for (const block of src.split('\n')) {
    const b = block.trim();
    if (!b) continue;
    let start = 0;
    for (let i = 0; i < b.length; i++) {
      const ch = b[i];
      if (ch === '.' || ch === '!' || ch === '?' || ch === '。') {
        // 소수점·천단위·약어 보호: 다음 글자가 공백이거나 끝일 때만 문장 끝
        const next = b[i + 1];
        const prevCh = b[i - 1] || '';
        if (next !== undefined && !/\s/.test(next) && !/[」』”’"')]/.test(next)) continue;
        if (ch === '.' && /\d/.test(prevCh) && next !== undefined && /\d/.test(next)) continue;
        // 날짜 점 표기 보호: 2026. 12. 20. 처럼 점으로 이어진 날짜 안에서는 자르지 않는다
        if (ch === '.') {
          const beforeSeg = b.slice(start, i);
          const afterDot = b.slice(i + 1);
          if (/\d\s*$/.test(beforeSeg) && /^\s*\d{1,2}\s*\./.test(afterDot)) continue;
          if (/(?:^|\D)\d{4}\s*\.\s*\d{1,2}\s*\.\s*\d{1,2}\s*\.\s*$/.test(b.slice(start, i + 1))) continue;
        }
        let end = i + 1;
        while (end < b.length && /[」』”’"')]/.test(b[end])) end++;
        const seg = b.slice(start, end).trim();
        if (seg) out.push(seg);
        // 다음 문장 시작으로 건너뛴다
        i = end - 1;
        start = end;
      }
    }
    const tail = b.slice(start).trim();
    if (tail) out.push(tail);
  }
  return out;
}

/** 단어 토큰 — 한글/영문 덩어리와 숫자(단위 포함) */
export function tokenize(s) {
  const t = normalizeDates(nfc(s));
  const re = /\d{4}-\d{2}(?:-\d{2})?|\d[\d,]*(?:\.\d+)?\s*(?:%|퍼센트|만\s*원|억\s*원|천\s*원|원|개월|년|월|일|주|시간|분|초|건|명|개|회|배|쪽|페이지|KB|MB|GB|ms|점|위|번|호|조|항)?|[가-힣]+|[A-Za-z][A-Za-z0-9_.\-]*/g;
  return t.match(re) || [];
}

const pad2 = (v) => String(v).padStart(2, '0');

/** 날짜 표기를 한 가지 꼴로 — 2026년 1월 5일 / 2026. 1. 5. / 2026-01-05 → 2026-01-05 */
export function normalizeDates(s) {
  let t = nfc(s);
  t = t.replace(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/g, (_, y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`);
  t = t.replace(/(\d{4})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.?/g, (_, y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`);
  t = t.replace(/(\d{4})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{1,2})/g, (_, y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`);
  t = t.replace(/(\d{4})\s*년\s*(\d{1,2})\s*월/g, (_, y, m) => `${y}-${pad2(m)}`);
  t = t.replace(/(\d{4})\s*\.\s*(\d{1,2})\s*\.(?!\d)/g, (_, y, m) => `${y}-${pad2(m)}`);
  return t;
}

/** 표기·서식만 다른지 비교하기 위한 정규화 — 날짜·쉼표·단위 띄어쓰기·목록 기호 */
export function normalizeFormat(s) {
  let t = normalizeDates(s);
  t = t.replace(/^\s*(?:[-•·▪◦*]|\d+[.)])\s+/, '');
  t = t.replace(/(\d)\s*,\s*(\d)/g, '$1,$2');
  t = t.replace(/(\d[\d,]*(?:\.\d+)?)\s+(?=(?:%|퍼센트|만\s*원|억\s*원|천\s*원|원|개월|년|월|일|주|시간|분|초|건|명|개|회|배|쪽|페이지|KB|MB|GB|ms|점|위|번|호|조|항))/g, '$1');
  t = t.replace(/([가-힣0-9])\s*~\s*([가-힣0-9])/g, '$1-$2');
  t = t.replace(/[“”"]/g, '"').replace(/[‘’']/g, "'");
  t = t.replace(/[（(]\s*/g, '(').replace(/\s*[）)]/g, ')');
  return t;
}

/** 문서 전체에서 수치 토큰을 뽑는다 — 날짜는 앞서 ISO 꼴로 바꿔 둔다 */
export function extractNumbers(s) {
  const t = normalizeDates(nfc(s)).replace(/^\s*\d+[.)]\s+/, '');
  const re = /\d{4}-\d{2}(?:-\d{2})?|\d[\d,]*(?:\.\d+)?\s*(?:%|퍼센트|억\s*원|천만\s*원|백만\s*원|만\s*원|천\s*원|원|개월|년|월|일|주|시간|분|초|건|명|개|회|배|쪽|페이지|KB|MB|GB|ms|점|위|번|호|조|항)?/g;
  const out = [];
  let m;
  while ((m = re.exec(t)) !== null) {
    const raw = m[0];
    if (raw.includes('-') && raw.length >= 7) { out.push(raw); continue; }
    const norm = raw.replace(/[\s,]/g, '').replace(/퍼센트/g, '%');
    out.push(norm);
  }
  return out;
}

/** 여러 개(다중집합) 차이 — a에서 b로 갔을 때 사라진 것/새로 생긴 것 */
export function multisetDiff(a, b) {
  const mb = new Map();
  for (const x of b) mb.set(x, (mb.get(x) || 0) + 1);
  const removed = [];
  for (const x of a) {
    const c = mb.get(x) || 0;
    if (c > 0) mb.set(x, c - 1);
    else removed.push(x);
  }
  const ma = new Map();
  for (const x of a) ma.set(x, (ma.get(x) || 0) + 1);
  const added = [];
  for (const x of b) {
    const c = ma.get(x) || 0;
    if (c > 0) ma.set(x, c - 1);
    else added.push(x);
  }
  return { removed, added };
}

export function countPhrase(haystackSqueezed, needleSqueezed) {
  if (!needleSqueezed) return 0;
  let count = 0, idx = 0;
  while ((idx = haystackSqueezed.indexOf(needleSqueezed, idx)) !== -1) {
    count++;
    idx += needleSqueezed.length;
  }
  return count;
}

/** 글자 단위 차이 — 표시용 스팬 [{op:'eq'|'del'|'ins', text}] */
export function charDiff(before, after) {
  const a = Array.from(nfc(before));
  const b = Array.from(nfc(after));
  const n = a.length, m = b.length;
  // 공통 접두·접미는 먼저 걷어낸다
  let start = 0;
  while (start < n && start < m && a[start] === b[start]) start++;
  let endA = n, endB = m;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const midA = a.slice(start, endA), midB = b.slice(start, endB);
  const ops = [];
  if (start > 0) ops.push({ op: 'eq', text: a.slice(0, start).join('') });
  if (midA.length && midB.length) {
    // 가운데 구간만 LCS
    const rows = midA.length + 1, cols = midB.length + 1;
    const dp = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (let i = midA.length - 1; i >= 0; i--) {
      for (let j = midB.length - 1; j >= 0; j--) {
        dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0, j = 0;
    const push = (op, ch) => {
      if (ops.length && ops[ops.length - 1].op === op) ops[ops.length - 1].text += ch;
      else ops.push({ op, text: ch });
    };
    while (i < midA.length && j < midB.length) {
      if (midA[i] === midB[j]) { push('eq', midA[i]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', midA[i]); i++; }
      else { push('ins', midB[j]); j++; }
    }
    while (i < midA.length) { push('del', midA[i]); i++; }
    while (j < midB.length) { push('ins', midB[j]); j++; }
  } else {
    if (midA.length) ops.push({ op: 'del', text: midA.join('') });
    if (midB.length) ops.push({ op: 'ins', text: midB.join('') });
  }
  if (endA < n) ops.push({ op: 'eq', text: a.slice(endA).join('') });
  return ops;
}

export function diffSummary(spans) {
  let del = '', ins = '';
  for (const s of spans) {
    if (s.op === 'del') del += s.text;
    if (s.op === 'ins') ins += s.text;
  }
  return { removed: del, added: ins, changedChars: del.length + ins.length };
}

export const NEG_TERMS = ['않', '못하', '못 ', '없', '아니', '아닙', '금지', '제외', '불가'];

export function negationCounts(s) {
  const t = nfc(s);
  const out = {};
  for (const w of NEG_TERMS) {
    const m = t.split(w).length - 1;
    out[w] = m;
  }
  return out;
}

export function negationSignature(s) {
  const c = negationCounts(s);
  return Object.keys(c).map((k) => `${k}${c[k]}`).join('|');
}

/** 따옴표에 든 말 · ASCII 낱말 · (주)법인명 — 바뀌면 안 되는 고유 표현 */
export function entityTokens(s) {
  const t = nfc(s);
  const set = new Set();
  const quoted = t.match(/[「『“"]([^」』”"]{1,40})[」』”"]/g) || [];
  for (const q of quoted) set.add('q:' + squeeze(q));
  const ascii = t.match(/[A-Za-z][A-Za-z0-9_.\-]{1,}/g) || [];
  for (const w of ascii) set.add('a:' + w.toLowerCase());
  const corp = t.match(/[(（]주[)）]\s?[가-힣A-Za-z0-9]+|㈜\s?[가-힣A-Za-z0-9]+/g) || [];
  for (const c of corp) set.add('c:' + squeeze(c));
  return set;
}

export function setDiff(a, b) {
  const onlyA = [...a].filter((x) => !b.has(x));
  const onlyB = [...b].filter((x) => !a.has(x));
  return { onlyA, onlyB };
}

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
