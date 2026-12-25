#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""e2e_ui.py — 수정 검수관 화면을 실제 Chromium 으로 몰고 HITL·규칙·재생 흐름을 확인한다.

    python3 tests/e2e_ui.py --base http://127.0.0.1:8787 [--shots docs/screenshots]

확인 항목 (검사마다 PASS/FAIL 출력, 실패 시 종료코드 1):
  1) 첫 화면: h1 하나 · 콘솔 오류 0 · 시나리오 30개 목록 · 기본 S27 자동 검수 결과 2건
  2) 승인(HITL): S01 경고를 승인하면 "승인한 경고" 목록으로 옮겨진다
  3) 거절 → 규칙 활성화: S12 의 판단 갈림 경고를 "이 변경만 넘어감" 으로 거절하면
     회귀시험을 통과해 규칙이 활성화되고 경고 수가 줄어든다
  4) 거절 → 규칙 차단: S11 의 수치 훼손 경고를 "이 변경만 넘어감" 으로 거절하면
     과거 정답 경고를 놓치게 되어(미탐 1건) 규칙이 차단된다
  5) 재생 화면: 9단계 타임라인 · 다음 단계로 이동 · 스테이지 갱신
  6) 규칙 화면 · 벤치마크 화면 렌더
  7) 390px 좁은 화면 가로 넘침 없음
  8) 측정할 때마다 종료 상태를 원래대로 되돌린다(localStorage 초기화)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=os.environ.get("BASE", "http://127.0.0.1:8787"))
    ap.add_argument("--shots", default="")
    ap.add_argument("--json", default="")
    args = ap.parse_args()
    base = args.base.rstrip("/")
    shots = Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    results = []

    def note(ok: bool, name: str, detail: str = ""):
        results.append({"ok": bool(ok), "name": name, "detail": detail})
        print(("PASS  " if ok else "FAIL  ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        console_errors = []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: console_errors.append("pageerror: " + str(e)))

        page.goto(base + "/#analyze", wait_until="networkidle")
        page.wait_for_function("window.__RG_READY__ && window.__RG_READY__.scenarios === 30", timeout=10000)
        page.wait_for_timeout(300)

        # 1) 첫 화면
        h1s = page.locator("h1:visible").count()
        note(page.locator("h1").count() == 1, "단일 h1", f"h1={page.locator('h1').count()}")
        note(len(console_errors) == 0, "콘솔 오류 없음", "; ".join(console_errors[:3]))
        note(page.evaluate("window.__RG_READY__.scenarios") == 30, "코퍼스 30개 로드")
        note(page.evaluate("window.__RG_READY__.activeRules") == 2, "초기 학습 규칙 2건 활성", str(page.evaluate("window.__RG_READY__.activeRules")))
        note(page.locator(".scenario-item").count() == 30, "시나리오 목록 30개")
        note(page.locator("#result-root .finding").count() == 3, "기본 S27: 경고 2 + 조용히 1", str(page.locator("#result-root .finding").count()))
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 2, "S27 알림 카드 2건")
        if shots:
            page.screenshot(path=str(shots / "01-analyze-desktop.png"), full_page=True)

        # 2) 승인(HITL): S01
        page.click('[data-scenario="S01"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 1, "S01 알림 1건")
        page.click('#result-root [data-action="approve"]')
        page.wait_for_timeout(120)
        txt = page.inner_text("#result-root")
        note("승인한 경고" in txt and "승인됨" in txt, "승인하면 승인 목록으로 이동")
        if shots:
            page.screenshot(path=str(shots / "02-hitl-approved.png"), full_page=True)

        # 3) 거절 → 규칙 활성화: S12 (판단 갈림 재작성)
        page.click('[data-scenario="S12"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        before_cards = page.locator("#result-root .finding:not(.quiet-item)").count()
        note(before_cards == 2, "S12 알림 2건(삭제 + 재작성)", str(before_cards))
        # 재작성 카드의 거절 버튼
        cards = page.locator("#result-root .finding:not(.quiet-item)")
        target = None
        for i in range(cards.count()):
            if "표현" in cards.nth(i).inner_text() or "다시 쓰기" in cards.nth(i).inner_text():
                target = cards.nth(i)
        note(target is not None, "S12 재작성 경고 찾음")
        if target is not None:
            target.locator('[data-action="open-reject"]').click()
            page.wait_for_timeout(120)
            if shots:
                page.screenshot(path=str(shots / "03-reject-reasons.png"), full_page=True)
            box = page.locator(".reject-box").first
            box.locator('input[type="radio"][value="this_only"]').check()
            box.locator('input[type="text"]').fill("같은 뜻으로 다듬은 문장 — 이번만 허용")
            box.locator('[data-action="submit-reject"]').click()
            page.wait_for_timeout(200)
            body = page.inner_text("#result-root")
            note("규칙 활성화" in body and "미탐 0" in body, "S12 거절 → 회귀시험 통과 · 규칙 활성화", body[body.find("과거"):body.find("과거") + 60].replace("\n", " "))
            note(page.locator("#result-root .finding:not(.quiet-item)").count() == 1, "S12 활성화 후 알림 1건으로 감소")
            note("학습 규칙" in body, "조용히 내려간 카드에 학습 규칙 표시")
            if shots:
                page.screenshot(path=str(shots / "04-rule-activated.png"), full_page=True)

        # 4) 거절 → 규칙 차단: S11 (수치 훼손)
        page.click('[data-scenario="S11"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        page.locator('#result-root .finding:not(.quiet-item) [data-action="open-reject"]').first.click()
        page.wait_for_timeout(120)
        box = page.locator(".reject-box").first
        box.locator('input[type="radio"][value="this_only"]').check()
        box.locator('[data-action="submit-reject"]').click()
        page.wait_for_timeout(200)
        body = page.inner_text("#result-root")
        note("규칙 차단" in body and "미탐 1" in body, "S11 수치 경고 거절 → 미탐 발생으로 규칙 차단")
        note("30일" in body or "60일" in body, "차단 사유에 놓친 경고 표시")
        if shots:
            page.screenshot(path=str(shots / "05-rule-blocked.png"), full_page=True)

        # 5) 재생 화면 — S27 결과로 재생
        page.click('[data-scenario="S27"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        page.click('[data-view-link="replay"]')
        page.wait_for_timeout(200)
        note(page.locator(".tl-step").count() == 9, "재생 타임라인 9단계", str(page.locator(".tl-step").count()))
        page.locator('[data-step="4"]').click()
        page.wait_for_timeout(100)
        note("scan_integrity" in page.inner_text("#replay-stage"), "5번째 단계(수치 무결성) 스테이지 표시")
        page.click("#replay-next")
        page.wait_for_timeout(100)
        note("classify_changes" in page.inner_text("#replay-stage"), "다음 단계 이동")
        if shots:
            page.screenshot(path=str(shots / "06-replay.png"), full_page=True)

        # 6) 규칙 · 벤치마크 화면
        page.click('[data-view-link="rules"]')
        page.wait_for_timeout(200)
        rules_txt = page.inner_text("#view-rules")
        note("R-1" in rules_txt and "R-4" in rules_txt, "규칙 화면: 활성 R-1·R-2·R-4 + 차단 R-3·R-5")
        note(page.locator("#active-rules .rule").count() == 3, "활성 규칙 3건")
        note(page.locator("#blocked-rules .rule").count() == 2, "차단 후보 2건")
        if shots:
            page.screenshot(path=str(shots / "07-rules.png"), full_page=True)

        page.click('[data-view-link="benchmark"]')
        page.wait_for_timeout(200)
        bench_txt = page.inner_text("#view-benchmark")
        note("0.980" in bench_txt and "0.310" in bench_txt, "벤치마크 표: F1 0.980 vs 0.310")
        note(page.locator("#bench-root table").first.locator("tbody tr").count() == 3, "벤치마크 비교표 3개 시스템")
        if shots:
            page.screenshot(path=str(shots / "08-benchmark.png"), full_page=True)

        page.click('[data-view-link="how"]')
        page.wait_for_timeout(150)
        note(page.locator("#view-how .step-card").count() == 5, "작동 방식 카드 5개")
        if shots:
            page.screenshot(path=str(shots / "09-how.png"), full_page=True)

        # 7) 390px 좁은 화면
        page.click('[data-view-link="analyze"]')
        page.click('[data-scenario="S27"]')
        page.click("#run-btn")
        page.wait_for_timeout(200)
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(250)
        ov = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
        note(ov["sw"] <= ov["cw"] + 1, "390px 가로 넘침 없음", json.dumps(ov))
        if shots:
            page.screenshot(path=str(shots / "10-analyze-390.png"), full_page=True)
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(100)
        ov2 = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
        note(ov2["sw"] <= ov2["cw"] + 1, "1440px 가로 넘침 없음", json.dumps(ov2))

        note(len(console_errors) == 0, "전체 흐름 콘솔 오류 없음", "; ".join(console_errors[:3]))

        # 8) 초기화
        page.evaluate("localStorage.removeItem('revision-guard-state-v1')")
        page.reload(wait_until="networkidle")
        page.wait_for_function("window.__RG_READY__ && window.__RG_READY__.activeRules === 2", timeout=10000)
        note(page.evaluate("window.__RG_READY__.activeRules") == 2, "초기화 후 학습 규칙 2건으로 복귀")

        browser.close()

    if args.json:
        Path(args.json).write_text(json.dumps({"base": base, "results": results, "passed": sum(r["ok"] for r in results), "total": len(results)}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    failed = [r for r in results if not r["ok"]]
    print(f"\n{len(results) - len(failed)}/{len(results)} 통과")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
