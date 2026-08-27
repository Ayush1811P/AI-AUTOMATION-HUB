#!/usr/bin/env python3
"""Interactive flow tests for AUTOMATION HB."""
import json, os, sys, re
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:8080")
SHOTS = "/home/user/shots"
os.makedirs(SHOTS, exist_ok=True)

CSV_PATH = "/home/user/tools/contacts.csv"

def make_csv():
    lines = ["Name,Number"]
    names = [
        "Rahul Sharma", "Priya Singh", "Amit Verma", "Sneha Patel", "Vikram Mehta",
        "Anjali Gupta", "Rohan Joshi", "Kavita Nair", "Arjun Reddy", "Pooja Iyer",
    ]
    for i in range(10):
        num = f"98{i:08d}"
        if i == 3:
            num = "1234"            # invalid
        if i == 7:
            num = "9812340000"      # duplicate of i==0? no; use valid dup below
        lines.append(f"{names[i]},{num}")
    lines.append("Priya Singh,9812340000")  # duplicate number
    lines.append("Vikram Mehta,")           # missing number
    lines.append(",9876500000")             # missing name
    open(CSV_PATH, "w").write("\n".join(lines) + "\n")

def log(msg):
    print(" •", msg)

def main():
    make_csv()
    fails = []
    def ok(name, cond, extra=""):
        log(("PASS " if cond else "FAIL ") + name + (f" — {extra}" if extra else ""))
        if not cond:
            fails.append(name)

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- Desktop create flow ----------
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(400)

        ok("step1 visible", page.locator("text=Add your contacts").count() > 0)
        ok("stepper says 1 of 2", page.locator('.stepper__step[data-step="1"]').get_attribute("aria-current") == "step")

        # upload csv
        page.set_input_files("#fileInput", CSV_PATH)
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/flow_desktop_step1_loaded.png")
        ok("file name shown", page.locator("text=contacts.csv").count() > 0)
        ok("valid count 9", "9 Ready" in page.inner_text("body"))
        ok("problems shown", page.locator("text=need attention").count() > 0)

        # expand problems
        page.click("details.problems summary")
        page.wait_for_timeout(200)
        ok("problem rows listed", page.locator(".problems__row").count() == 4)
        page.screenshot(path=f"{SHOTS}/flow_desktop_problems.png")

        # continue
        page.click("#continueStep")
        page.wait_for_timeout(400)
        page.screenshot(path=f"{SHOTS}/flow_desktop_step2.png")
        ok("step2 visible", page.locator("text=Write your message").count() > 0)
        ok("stepper 2 current", page.locator('.stepper__step[data-step="2"]').get_attribute("aria-current") == "step")
        ok("summary contacts 9", "9" in page.locator("#wizard").inner_text())
        ok("preview name Rahul Sharma", "Rahul Sharma" in page.locator("#previewName").inner_text())
        ok("template chips", page.locator("#tplChips .chip").count() >= 3)

        # switch template
        page.click('.chip[data-tpl-id="tpl-short"]')
        page.wait_for_timeout(150)
        ok("short tpl applied", "Reply in one line" in page.input_value("#msgEditor"))

        # new template
        page.click("[data-new-tpl]")
        page.wait_for_timeout(150)
        page.fill("#newTplName", "Test Greeting")
        page.fill("#newTplBody", "Hi {name}, just testing!")
        page.click("#saveTpl")
        page.wait_for_timeout(250)
        ok("template saved + applied", "just testing!" in page.input_value("#msgEditor"))
        ok("template chip added", page.locator('#tplChips .chip[data-tpl-id]').count() >= 4)

        # back to step 1
        page.click("#backStep2")
        page.wait_for_timeout(200)
        ok("back to step1 keeps file", page.locator("text=Contacts added").count() > 0)
        page.click("#continueStep")
        page.wait_for_timeout(300)

        # start -> confirmation dialog
        page.click("#startBtn")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/flow_desktop_confirm.png")
        ok("confirm dialog title", page.locator("text=Start Automation?").count() > 0)
        ok("confirm counts 9", "9 contacts" in page.locator(".dialog").inner_text())

        # cancel first
        page.click(".dialog button:has-text('Cancel')")
        page.wait_for_timeout(250)
        ok("dialog closed", page.locator(".dialog").count() == 0)

        # start for real
        page.click("#startBtn")
        page.wait_for_timeout(200)
        page.click(".dialog button:has-text('Yes, Start')")
        page.wait_for_timeout(900)
        page.screenshot(path=f"{SHOTS}/flow_desktop_running.png")
        ok("navigated to running", "running.html" in page.url)
        ok("running badge", page.locator("text=Running").count() > 0)
        ok("progress bar present", page.locator(".progress__bar").count() > 0)

        # wait for progress to advance
        page.wait_for_timeout(2400)
        body_txt = page.inner_text("body")
        ok("counts advanced", "Sent" in body_txt)

        # pause
        page.click("#pauseBtn")
        page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOTS}/flow_desktop_paused.png")
        ok("paused badge", page.locator("text=Paused").count() > 0)
        ok("resume btn", page.locator("#resumeBtn").count() > 0)

        # resume
        page.click("#resumeBtn")
        page.wait_for_timeout(600)
        ok("resumed running", page.locator("#pauseBtn").count() > 0)

        # stop with confirm
        page.click("#stopBtn")
        page.wait_for_timeout(250)
        ok("stop confirm dialog", page.locator("text=Stop Automation?").count() > 0)
        page.click(".dialog button:has-text('Yes, Stop')")
        page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOTS}/flow_desktop_stopped.png")
        ok("stopped state", page.locator("text=Automation stopped").count() > 0)
        ctx.close()

        # ---------- Mobile bottom-sheet dialog ----------
        ctx = browser.new_context(viewport={"width": 320, "height": 700})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        page.set_input_files("#fileInput", CSV_PATH)
        page.wait_for_timeout(700)
        page.click("#continueStep")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/flow_mobile_step2.png")
        page.click("#startBtn")
        page.wait_for_timeout(350)
        page.screenshot(path=f"{SHOTS}/flow_mobile_sheet.png")
        dlg = page.locator(".dialog")
        box = dlg.bounding_box()
        ok("mobile sheet near bottom", box and box["y"] > 250 and box["width"] <= 320, str(box))
        page.click(".dialog button:has-text('Cancel')")
        ctx.close()

        # ---------- Theme toggle ----------
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(f"{BASE}/settings.html", wait_until="load")
        page.wait_for_timeout(300)
        page.click(".toggle__track")
        page.wait_for_timeout(300)
        theme = page.evaluate("document.documentElement.getAttribute('data-theme')")
        ok("dark theme applied", theme == "dark")
        page.screenshot(path=f"{SHOTS}/flow_mobile_settings_dark.png")
        page.click(".toggle__track")
        page.wait_for_timeout(200)
        page.evaluate("localStorage.clear()")
        ctx.close()

        # ---------- WhatsApp disconnected banner ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        page.goto(f"{BASE}/settings.html", wait_until="load")
        page.wait_for_timeout(300)
        page.click("#disconnectBtn")
        page.wait_for_timeout(250)
        page.click(".dialog button:has-text('Disconnect')")
        page.wait_for_timeout(400)
        page.goto(f"{BASE}/whatsapp.html", wait_until="load")
        page.wait_for_timeout(600)
        page.screenshot(path=f"{SHOTS}/flow_desktop_disconnected.png")
        ok("disconnected banner", page.locator("text=WhatsApp is not connected").count() > 0)
        page.click("#connectWa")
        page.wait_for_timeout(1400)
        ok("reconnected banner", page.locator("text=WhatsApp Connected").count() > 0)
        page.evaluate("localStorage.clear()")
        ctx.close()

        # ---------- Complete flow via xlsx stub ----------
        ctx = browser.new_context(viewport={"width": 412, "height": 915})
        page = ctx.new_page()
        page.goto(f"{BASE}/create.html", wait_until="load")
        page.wait_for_timeout(300)
        open("/home/user/tools/customers.xlsx", "wb").write(b"PK\x03\x04fake")
        page.set_input_files("#fileInput", "/home/user/tools/customers.xlsx")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/flow_mobile_xlsx_loaded.png")
        ok("xlsx accepted", "customers.xlsx" in page.inner_text("body"))
        ok("238 ready", "238 Ready" in page.inner_text("body"))
        page.click("#continueStep")
        page.wait_for_timeout(300)
        page.click("#startBtn")
        page.wait_for_timeout(250)
        page.click(".dialog button:has-text('Yes, Start')")
        page.wait_for_timeout(1600)
        # should be running with total 238
        txt = page.inner_text("body")
        ok("running 238 total", "/ 238" in txt or "238" in txt)
        page.evaluate("localStorage.clear()")
        ctx.close()

        browser.close()

    print("\n=== RESULTS ===")
    print("FAILED:" if fails else "ALL FLOW TESTS PASSED")
    for f in fails:
        print("  FAIL", f)
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    main()
