import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  squeeze, similarity, levenshtein, fuzzyContains, splitSentences, extractNumbers,
  normalizeDates, normalizeFormat, multisetDiff, countPhrase, charDiff, negationSignature, entityTokens, setDiff,
} from '../engine/text.js';

test('squeeze — 공백·문장부호를 걷어낸다', () => {
  assert.equal(squeeze('할 수 있습니다.'), squeeze('할수있습니다'));
  assert.equal(squeeze('5,000만 원'), squeeze('5000 만원'));
  assert.equal(squeeze('「초안」'), squeeze('초안'));
});

test('similarity / levenshtein — 0..1', () => {
  assert.equal(similarity('같은 문장입니다.', '같은 문장입니다'), 1);
  assert.equal(levenshtein('kitten', 'sitting'), 3);
  assert.ok(similarity('주문 후 즉시 출고해 드립니다.', '주문 후 최대한 빨리 출고해 드립니다.') < 0.9);
  assert.ok(similarity('신청서는 이메일로 보내 주시면 접수됩니다.', '신청서를 이메일로 보내 주시면 접수가 완료됩니다.') > 0.6);
});

test('fuzzyContains — 살짝 다른 문구도 찾는다', () => {
  assert.equal(fuzzyContains('문의는 전용 이메일로 받습니다.', '문의는 전용 이메일로 받습니다'), true);
  assert.equal(fuzzyContains('문의는 전용 이메일로 받습니다.', '전혀 다른 문장입니다'), false);
});

test('splitSentences — 날짜 점 표기(2026. 12. 20.)에서 자르지 않는다', () => {
  const s = '참가 신청은 2026. 12. 20. 까지 받습니다. 결과 발표는 2027. 1. 5. 에 있습니다.';
  const out = splitSentences(s);
  assert.equal(out.length, 2);
  assert.ok(out[0].includes('2026. 12. 20. 까지'));
  assert.ok(out[1].startsWith('결과 발표는'));
  // 소수점도 보호
  assert.equal(splitSentences('수수료는 4.5%입니다. 다음 줄입니다.').length, 2);
});

test('splitSentences — 코드는 줄 단위', () => {
  const code = 'a\n\n  b  \n c';
  assert.deepEqual(splitSentences(code, 'code'), ['a', '  b', ' c']);
});

test('extractNumbers — 금액·날짜·단위를 같은 꼴로', () => {
  assert.deepEqual(extractNumbers('총 사업비는 5,000만 원입니다.'), ['5000만원']);
  assert.deepEqual(extractNumbers('총 사업비는 5000 만원입니다.'), ['5000만원']);
  assert.deepEqual(extractNumbers('2026. 12. 20. 까지'), extractNumbers('2026년 12월 20일까지'));
  assert.deepEqual(extractNumbers('수수료율은 10%입니다.'), ['10%']);
  assert.deepEqual(extractNumbers('총 사업비는 2억 원입니다.'), ['2억원']);
});

test('normalizeFormat — 날짜 표기만 다르면 같아진다', () => {
  assert.equal(
    squeeze(normalizeFormat('행사는 2027. 2. 10. 부터 2027. 2. 11. 까지 진행합니다.')),
    squeeze(normalizeFormat('행사는 2027년 2월 10일부터 2027년 2월 11일까지 진행합니다.')),
  );
  assert.notEqual(
    squeeze(normalizeFormat('지원 기간은 3개월입니다.')),
    squeeze(normalizeFormat('지원 기간은 6개월입니다.')),
  );
});

test('normalizeDates — ISO 꼴', () => {
  assert.equal(normalizeDates('2026년 1월 5일'), '2026-01-05');
  assert.equal(normalizeDates('2026. 1. 5.'), '2026-01-05');
});

test('multisetDiff — 사라진 수치·새 수치', () => {
  const d = multisetDiff(['30일', '20명'], ['30일', '60명']);
  assert.deepEqual(d.removed, ['20명']);
  assert.deepEqual(d.added, ['60명']);
});

test('countPhrase — 겹치지 않게 센다', () => {
  assert.equal(countPhrase(squeeze('초안 작성. 초안 검토. 초안 제출.'), squeeze('초안')), 3);
  assert.equal(countPhrase('', 'x'), 0);
});

test('charDiff — 지운 글과 더한 글', () => {
  const before = '금액은 5,000만 원입니다.';
  const after = '금액은 4,800만 원입니다.';
  const spans = charDiff(before, after);
  const del = spans.filter((s) => s.op === 'del').map((s) => s.text).join('');
  const ins = spans.filter((s) => s.op === 'ins').map((s) => s.text).join('');
  assert.ok(del.length > 0 && ins.length > 0);
  assert.equal(spans.filter((s) => s.op !== 'ins').map((s) => s.text).join(''), before);
  assert.equal(spans.filter((s) => s.op !== 'del').map((s) => s.text).join(''), after);
});

test('negationSignature — 부정 표현이 바뀌면 다르다', () => {
  assert.notEqual(
    negationSignature('광고가 표시되지 않습니다.'),
    negationSignature('광고가 표시됩니다.'),
  );
  assert.equal(negationSignature('참가비는 없습니다.'), negationSignature('참가비는 없습니다.'));
});

test('entityTokens — (주)법인명·영문 이름·따옴표 말', () => {
  const a = entityTokens('(주)한빛소프트와 「표준약관」, Pickle 을 쓴다.');
  const b = entityTokens('(주)한빛소프트와 「표준약관」, Pickle 을 쓴다.');
  const c = entityTokens('(주)한빛소프트와 「표준계약」을 쓴다.');
  assert.equal(setDiff(a, b).onlyA.length, 0);
  const d = setDiff(a, c);
  assert.ok(d.onlyA.some((x) => x.startsWith('q:') && x.includes('표준약관')));
  assert.ok(d.onlyB.some((x) => x.startsWith('q:') && x.includes('표준계약')));
  assert.ok(d.onlyA.some((x) => x.includes('pickle')));
});
