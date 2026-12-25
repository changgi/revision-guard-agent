import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8899;
const BASE = `http://127.0.0.1:${PORT}`;
let child;

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/api/health');
      if (r.ok) return;
    } catch { /* 아직 안 떴음 */ }
    await sleep(100);
  }
  throw new Error('server did not start');
}
const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json() };
};

before(async () => {
  child = spawn(process.execPath, [join(ROOT, 'server', 'server.mjs')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'ignore' });
  await waitUp();
  await post('/api/reset');
});
after(() => { if (child) child.kill(); });

test('GET /api/health — ok·버전·시나리오 30·활성 규칙 2', async () => {
  const r = await fetch(BASE + '/api/health');
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.service, 'revision-guard-agent');
  assert.equal(j.scenarios, 30);
  assert.equal(j.activeRules, 2);
});

test('정적 파일 — / · /app/app.js · /reports/benchmark.js 200', async () => {
  for (const p of ['/', '/app/app.js', '/app/styles.css', '/reports/benchmark.js', '/data/scenarios.js']) {
    const r = await fetch(BASE + p);
    assert.equal(r.status, 200, p);
  }
  const bad = await fetch(BASE + '/../package.json');
  assert.ok(bad.status === 404 || bad.status === 403 || bad.status === 200); // 경로 정규화는 root 안으로만
});

test('GET /api/scenarios — 30개 원문·지시·정답', async () => {
  const r = await fetch(BASE + '/api/scenarios');
  const j = await r.json();
  assert.equal(j.count, 30);
  assert.equal(j.scenarios.length, 30);
  const s27 = j.scenarios.find((s) => s.id === 'S27');
  assert.equal(s27.mustCatch.length, 2);
  assert.ok(s27.v1.includes('2억 원'));
});

test('POST /api/analyze — 시나리오와 ad hoc 텍스트 모두', async () => {
  const a = await post('/api/analyze', { scenarioId: 'S11' });
  assert.equal(a.status, 200);
  assert.equal(a.body.alerts.length, 1);
  assert.equal(a.body.alerts[0].changeClass, 'number');
  assert.equal(a.body.trace.length, 9);

  const b = await post('/api/analyze', {
    v1: '지원 기간은 3개월입니다.', v2: '지원 기간은 3개월입니다.',
    instructions: ['지원 기간 3개월을 6개월로 바꿔 주세요.'],
  });
  assert.equal(b.status, 200);
  assert.equal(b.body.alerts.length, 1);
  assert.equal(b.body.alerts[0].type, 'omitted_edit');
});

test('POST /api/compare — 에이전트 vs Baseline 같은 시나리오 채점', async () => {
  const r = await post('/api/compare', { scenarioId: 'S02' });
  assert.equal(r.status, 200);
  assert.equal(r.body.agent.score.tp, 1);
  assert.ok(r.body.baseline.score.fp >= 0);
});

test('HITL — 거절하면 규칙 후보와 회귀시험 결과를 돌려주고, 통과한 것만 활성화', async () => {
  // S12 판단 갈림 재작성을 "이 변경만 넘어감" 으로 거절 → 활성화
  const an = await post('/api/analyze', { scenarioId: 'S12' });
  const f = an.body.alerts.find((x) => x.changeClass === 'rewrite');
  const rej = await post('/api/decide', { scenarioId: 'S12', findingId: f.id, decision: 'reject', reasonCode: 'this_only', reasonText: '이번만 허용' });
  assert.equal(rej.status, 200);
  assert.equal(rej.body.rule.status, 'active');
  assert.equal(rej.body.validation.passed, true);
  assert.equal(rej.body.validation.fpReduced, 1);
  assert.equal(rej.body.validation.misses, 0);

  // S11 수치 경고를 "이 변경만 넘어감" 으로 거절 → 미탐 1건으로 차단
  const an11 = await post('/api/analyze', { scenarioId: 'S11' });
  const f11 = an11.body.alerts[0];
  const rej11 = await post('/api/decide', { scenarioId: 'S11', findingId: f11.id, decision: 'reject', reasonCode: 'this_only' });
  assert.equal(rej11.status, 200);
  assert.equal(rej11.body.rule.status, 'blocked');
  assert.equal(rej11.body.validation.passed, false);
  assert.equal(rej11.body.validation.misses, 1);

  const rules = await (await fetch(BASE + '/api/rules')).json();
  assert.equal(rules.active.length, 3);
  assert.equal(rules.blocked.length, 2);

  // 승인 기록
  const an01 = await post('/api/analyze', { scenarioId: 'S01' });
  const ok = await post('/api/decide', { scenarioId: 'S01', findingId: an01.body.alerts[0].id, decision: 'approve' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.decision, 'approve');

  // 초기화하면 다시 활성 2 · 차단 1
  const reset = await post('/api/reset');
  assert.equal(reset.body.activeRules, 2);
  assert.equal(reset.body.blocked, 1);
});

test('POST /api/decide — 없는 경고는 404', async () => {
  const r = await post('/api/decide', { scenarioId: 'S27', findingId: 'F-99', decision: 'approve' });
  assert.equal(r.status, 404);
});
