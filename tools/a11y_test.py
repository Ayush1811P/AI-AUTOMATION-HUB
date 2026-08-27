#!/usr/bin/env python3
"""Accessibility & UX edge-case tests for AUTOMATION HB."""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:8080")
SHOTS = "/home/user/shots"
os.makedirs(SHOTS, exist_ok=True)
CSV = "/home/user/tools/contacts.csv"

fails = []
def ok(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (f" — {extra}" if extra else ""))
    if not cond:
        fails.append(name)

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---- Keyboard navigation on create (desktop) ----
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        page.keyboard.press("Tab")
        page.wait_for_timeout(80)
        first = page.evaluate("document.activeElement ? (document.activeElement.tagName + '.' + (document.activeElement.className||'').split(' ').slice(0,2).join('.')) : 'none'")
        ok("Tab focuses first control", "BUTTON" in first or "LABEL" in first or "A." in first, first)
        # tab through controls — every focus target should be interactive
        bad = None
        for _ in range(6):
            page.keyboard.press("Tab")
            el = page.evaluate("document.activeElement ? document.activeElement.tagName : ''")
            if el not in ("BUTTON", "A", "INPUT", "LABEL", "SELECT", "TEXTAREA"):
                bad = el
                break
        ok("Tab stays on interactive elements", bad is None, ("landed on " + str(bad)) if bad else "")

        # ---- ESC closes dialog ----
        page.set_input_files("#fileInput", CSV)
        page.wait_for_timeout(700)
        page.click("#continueStep")
        page.wait_for_timeout(250)
        page.click("#startBtn")
        page.wait_for_timeout(300)
        ok("dialog open", page.locator(".dialog").count() == 1)
        page.keyboard.press("Escape")
        page.wait_for_timeout(350)
        ok("Escape closes dialog", page.locator(".dialog").count() == 0)
        ctx.close()

        # ---- Mobile: logcards vs desktop table ----
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(f"{BASE}/history.html?automation=aug-feedback", wait_until="load")
        page.wait_for_timeout(700)
        ok("mobile uses logcards", page.locator(".logcards").is_visible() and not page.locator(".table-wrap").is_visible())
        page.screenshot(path=f"{SHOTS}/a11y_mobile_detail.png")
        ctx.close()

        ctx = browser.new_context(viewport={"width": 1024, "height": 800})
        page = ctx.new_page()
        page.goto(f"{BASE}/history.html?automation=aug-feedback", wait_until="load")
        page.wait_for_timeout(700)
        ok("desktop uses table", page.locator(".table-wrap").is_visible() and not page.locator(".logcards").is_visible())
        ctx.close()

        # ---- Auto-completion of small automation ----
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        page.set_input_files("#fileInput", CSV)  # 9 valid contacts
        page.wait_for_timeout(700)
        page.click("#continueStep")
        page.wait_for_timeout(300)
        page.click("#startBtn")
        page.wait_for_timeout(250)
        page.click(".dialog button:has-text('Yes, Start')")
        page.wait_for_timeout(1500)
        # wait for completion: 9 contacts, ~1/tick at 700ms ≈ 7s + margin
        try:
            page.wait_for_selector("text=Automation Complete", timeout=30000)
            ok("automation auto-completes", True)
        except Exception:
            ok("automation auto-completes", False)
        page.screenshot(path=f"{SHOTS}/a11y_mobile_completed.png")
        ctx.close()

        # ---- Toast on pause ----
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.goto(f"{BASE}/running.html?id=june-promo", wait_until="load")
        page.wait_for_timeout(600)
        page.click("#resumeBtn")
        page.wait_for_timeout(900)
        page.click("#pauseBtn")
        page.wait_for_timeout(600)
        ok("toast appears", page.locator(".toast").count() > 0)
        ok("paused state shown", page.locator("#resumeBtn").count() > 0)
        page.screenshot(path=f"{SHOTS}/a11y_paused_toast.png")
        ctx.close()

        # ---- Landscape mobile: running controls reachable ----
        ctx = browser.new_context(viewport={"width": 844, "height": 390})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        page.set_input_files("#fileInput", CSV)
        page.wait_for_timeout(700)
        page.click("#continueStep")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/a11y_landscape_step2.png")
        # sticky actions visible in viewport
        box = page.locator("#startBtn").bounding_box()
        ok("landscape start button visible", box and box["y"] < 390 and box["y"] > 0, str(box))
        ctx.close()

        # ---- Reduced motion: dialogs still function ----
        ctx = browser.new_context(viewport={"width": 360, "height": 740}, reduced_motion="reduce")
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        page.set_input_files("#fileInput", CSV)
        page.wait_for_timeout(700)
        page.click("#continueStep")
        page.wait_for_timeout(200)
        page.click("#startBtn")
        page.wait_for_timeout(300)
        ok("dialog works with reduced motion", page.locator(".dialog").count() == 1)
        page.click(".dialog button:has-text('Cancel')")
        ctx.close()

        # ---- Empty history state ----
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(f"{BASE}/history.html", wait_until="load")
        page.wait_for_timeout(300)
        # seed state, then empty the automations list (as a backend with no data would return)
        page.evaluate("""
          const s = JSON.parse(localStorage.getItem('wts_state_v1') || 'null') || {automations: []};
          s.automations = [];
          localStorage.setItem('wts_state_v1', JSON.stringify(s));
        """)
        page.reload()
        page.wait_for_timeout(700)
        ok("empty state shown", page.locator("text=No automations yet").count() > 0)
        page.screenshot(path=f"{SHOTS}/a11y_empty_history.png")
        page.evaluate("localStorage.clear()")
        ctx.close()

        browser.close()

    print("\n=== RESULTS ===")
    if fails:
        print("FAILED:")
        for f in fails:
            print("  FAIL", f)
        sys.exit(1)
    print("ALL A11Y TESTS PASSED")

if __name__ == "__main__":
    main()
