#!/usr/bin/env python3
"""AUTOMATION HB — responsive verification harness.

For every page × viewport, checks:
  · no horizontal overflow (elements poking past the viewport)
  · no clipped text in visible containers
  · no zero-size interactive controls
Captures screenshots for visual review.
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:8080")
SHOTS = "/home/user/shots"
os.makedirs(SHOTS, exist_ok=True)

WIDTHS = [320, 360, 375, 390, 412, 480, 600, 768, 820, 1024, 1280, 1440, 1600, 1920, 2560]
PORTRAIT = [("mobile", 390, 844), ("tablet", 820, 1180), ("desktop", 1440, 900), ("ultrawide", 2560, 1200)]
LANDSCAPE = [("mobile-landscape", 844, 390), ("tablet-landscape", 1180, 820), ("short-desktop", 1440, 620), ("laptop", 1280, 700)]

PAGES = [
    "index.html",
    "whatsapp.html",
    "create.html",
    "running.html?id=aug-feedback",
    "running.html?id=june-promo",
    "history.html",
    "history.html?automation=aug-feedback",
    "email.html",
    "settings.html",
]

JS_CHECKS = """
() => {
  const vw = window.innerWidth;
  const offenders = [];
  const clipped = [];
  const tiny = [];
  const skipTags = new Set(['SCRIPT','STYLE','NOSCRIPT','HEAD','TITLE','META','LINK']);

  document.querySelectorAll('body *').forEach(el => {
    if (skipTags.has(el.tagName)) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;

    // Horizontal overflow: only matters if no ancestor clips horizontally
    let anc = el.parentElement, contained = false;
    while (anc && anc !== document.body) {
      const a = getComputedStyle(anc).overflowX;
      if (a === 'hidden' || a === 'clip' || a === 'auto' || a === 'scroll') { contained = true; break; }
      anc = anc.parentElement;
    }
    if (!contained) {
      if (r.right > vw + 1 || r.left < -1) {
        // ignore fixed bars that intentionally span width
        offenders.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0,3).join('.') : '',
          id: el.id || '',
          left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width)
        });
      }
    }

    // Text clipping: element has text, no wrapping escape, but content overflows
    if (el.children.length === 0 && (el.textContent || '').trim().length > 0) {
      if (r.width > 0 && (el.scrollWidth > el.clientWidth + 1) && cs.overflow !== 'visible') {
        clipped.push({ cls: cs.whiteSpace === 'nowrap' ? 'nowrap' : 'clip', text: el.textContent.trim().slice(0, 30) });
      }
    }

    // Interactive element too small for touch
    if (['BUTTON','A','INPUT','SELECT','TEXTAREA','LABEL'].includes(el.tagName) && el.offsetParent !== null) {
      const vh = el.classList.contains('visually-hidden');
      if (!vh && r.width > 2 && r.height > 2 && (r.width < 32 || r.height < 32)) {
        tiny.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0,30), w: Math.round(r.width), h: Math.round(r.height) });
      }
    }
  });

  return { vw, docScroll: document.documentElement.scrollWidth, offenders: offenders.slice(0, 12), clipped: clipped.slice(0, 8), tiny: tiny.slice(0, 8) };
}
"""

results = {"fail": [], "notes": []}

def check(url, width, height, page_ctx, browser):
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    try:
        page.goto(f"{BASE}/{url}", wait_until="load", timeout=20000)
        page.wait_for_timeout(1200)  # let skeletons/render settle
        data = page.evaluate(JS_CHECKS)
        if data["offenders"]:
            errors.append(f"OVERFLOW x{len(data['offenders'])}: {data['offenders'][:4]}")
        if data["clipped"]:
            errors.append(f"CLIPPED x{len(data['clipped'])}: {data['clipped'][:3]}")
        if data["tiny"]:
            errors.append(f"TINY x{len(data['tiny'])}: {data['tiny'][:3]}")
        if data["docScroll"] > width + 1:
            errors.append(f"DOC-SCROLL {data['docScroll']} > {width}")
        key = url.replace("/", "_").replace("?", "_").replace("=", "_")
        page.screenshot(path=f"{SHOTS}/{key}__{width}x{height}.png", full_page=False)
    except Exception as e:
        errors.append(f"EXCEPTION: {e}")
    ctx.close()
    return errors

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    viewports = []
    if mode in ("all", "widths"):
        for w in WIDTHS:
            viewports.append((f"w{w}", w, 900 if w >= 1024 else 844))
    if mode in ("all", "portrait"):
        for name, w, h in PORTRAIT:
            viewports.append((name, w, h))
    if mode in ("all", "landscape"):
        for name, w, h in LANDSCAPE:
            viewports.append((name, w, h))

    pages_to_check = PAGES if mode in ("all", "pages", "widths", "portrait", "landscape") else [sys.argv[2]]

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = None
        for pg in pages_to_check:
            for name, w, h in viewports:
                errs = check(pg, w, h, name, browser)
                if errs:
                    for e in errs:
                        results["fail"].append(f"{pg} @ {name}({w}x{h}): {e}")
                else:
                    results["notes"].append(f"ok {pg} @ {name}({w}x{h})")
        browser.close()

    print(f"\n=== {len(results['fail'])} failures ===")
    for f in results["fail"]:
        print(" FAIL", f)
    print(f"=== {len(results['notes'])} passes ===")
    for n in results["notes"][:40]:
        print(" ok  ", n)
    if len(results["notes"]) > 40:
        print(f"      … and {len(results['notes'])-40} more")
    print(f"\nScreenshots → {SHOTS}")
    sys.exit(1 if results["fail"] else 0)

if __name__ == "__main__":
    main()
