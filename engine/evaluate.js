// 채점 — 예측(알림)과 정답(mustCatch)을 맞춰 정밀도·재현율·오탐을 센다.

import { squeeze } from './text.js';

export function findingText(f) {
  return [f.quote, f.evidence && f.evidence.before, f.evidence && f.evidence.after, f.detail, f.title]
    .filter(Boolean).join(' ');
}

export function predictionsFromResult(result) {
  return (result.alerts || []).map((f) => ({
    id: f.id, type: f.type, instructionIndex: f.instructionIndex, changeClass: f.changeClass,
    text: findingText(f),
  }));
}

export function predictionsFromBaseline(base) {
  return (base.findings || []).map((f, i) => ({
    id: 'B' + (i + 1), type: f.type, instructionIndex: f.instructionIndex, changeClass: f.changeClass,
    text: [f.text, f.detail, f.quote].filter(Boolean).join(' '),
  }));
}

function matches(pred, mc) {
  if (pred.type !== mc.type) return false;
  const byInstruction = mc.instruction != null && pred.instructionIndex === mc.instruction - 1;
  if (byInstruction) return true;
  if (mc.match) {
    const hay = squeeze(pred.text || '');
    return hay.includes(squeeze(mc.match));
  }
  return false;
}

/** @returns {{tp:number, fp:number, fn:number, precision:number, recall:number, f1:number, matches:Array, falsePositives:Array, misses:Array}} */
export function evaluate(predictions, truth) {
  const mustCatch = truth || [];
  const usedPred = new Set();
  const matched = [];
  for (const mc of mustCatch) {
    const idx = predictions.findIndex((p, i) => !usedPred.has(i) && matches(p, mc));
    if (idx >= 0) { usedPred.add(idx); matched.push({ mc, pred: predictions[idx] }); }
  }
  const tp = matched.length;
  const fn = mustCatch.length - tp;
  const fp = predictions.length - tp;
  const misses = mustCatch.filter((mc) => !matched.some((m) => m.mc === mc));
  const falsePositives = predictions.filter((_, i) => !usedPred.has(i));
  const precision = predictions.length ? tp / predictions.length : (tp === 0 ? 1 : 0);
  const recall = mustCatch.length ? tp / mustCatch.length : 1;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const falseAlarmRate = predictions.length ? fp / predictions.length : 0; // 오탐 / 전체 알림
  return { tp, fp, fn, precision, recall, f1, falseAlarmRate, matches: matched, falsePositives, misses };
}

export function round3(x) { return Math.round(x * 1000) / 1000; }
