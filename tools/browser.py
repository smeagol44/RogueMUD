"""Smoke test the distribution. Requires Playwright for Python and Chromium."""
import os
import threading
import functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

dist = Path(__file__).resolve().parents[1] / "apps/game/dist"
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=dist))
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as pl:
    browser = pl.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(4000)
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.wait_for_selector("canvas")
    click = lambda s: page.locator("#" + s).click()
    text = lambda s: page.locator("#" + s).inner_text()
    press = page.keyboard.press

    def select(x, y):
        box = page.locator("canvas").bounding_box()
        page.mouse.click(box["x"] + box["width"] * (x + .5) / 21,
                         box["y"] + box["height"] * (y + .5) / 13)

    select(4,4)
    assert "Votive brazier" in text("inspect"), text("inspect")
    select(6,4)
    assert "Oak crate" in text("inspect")
    click("cast")
    assert "catches" in text("log"), text("log")
    press("j")
    page.fill("#idea", "Oil is the cause")
    page.fill("#prediction", "Oil burns blue")
    page.locator("#note button").click()
    page.locator("button[id^=yes]").first.click()
    assert "supported" in text("body")
    press("Escape")
    page.reload()
    page.wait_for_selector("canvas")
    assert "001" in text("top")
    click("settings")
    click("verify")
    assert "matches" in text("report")
    click("restart")
    print("PASS selection, ignition, journal, refresh, replay")
    press("r")
    click("node9")
    page.select_option("#port0","7")
    assert "expects Entity" in text("diagnostic")
    assert page.locator("#run").is_disabled()
    page.select_option("#port0","5")
    assert "Valid" in text("diagnostic")
    click("blank")
    for op, ports in [("Self", []), ("Target", []), ("Direction", [1,2]), ("Force", []), ("Impulse", [2,3,4])]:
        page.select_option("#op",op)
        click("add")
        for j, src in enumerate(ports):
            page.select_option(f"#port{j}",str(src))
    assert "Valid" in text("diagnostic")
    page.select_option("#target","4")
    click("run")
    assert "opens" in text("log"), text("log")
    print("PASS editor invalid inputs and hand-built force graph")
    for _ in range(28):
        if "Heart of Dusk" in text("inspect"):
            break
        press("d")
    assert "Heart of Dusk" in text("inspect"), text("inspect")
    click("take")
    for _ in range(23):
        if page.locator("dialog").is_visible():
            break
        press("a")
    assert "escaped" in text("heading").lower(), text("heading")
    click("giftember")
    assert "ossuary" in text("location").lower()
    page.reload()
    page.wait_for_selector("canvas")
    assert "ossuary" in text("location").lower()
    click("settings")
    click("verify")
    assert "matches" in text("report")
    with page.expect_download() as dl:
        click("export")
    saved = dl.value.path()
    click("restart")
    click("settings")
    page.locator("#file").set_input_files(saved)
    page.wait_for_selector("dialog",state="hidden")
    assert "ossuary" in text("location").lower()
    click("settings")
    click("restart")
    press("w")
    for _ in range(25):
        if page.locator("dialog").is_visible():
            break
        press("Space")
    assert "claims" in text("heading").lower(), text("heading")
    click("retry")
    print("PASS escape, restart and death")
    for width,height in [(1440,900),(1024,768),(390,844)]:
        page.set_viewport_size({"width":width,"height":height})
        assert page.evaluate("document.body.scrollWidth") <= width
        click("runes")
        assert page.locator("#scroll").is_visible()
        press("Escape")
    assert not errors, errors
    print("PASS responsive widths and no uncaught exceptions")
    browser.close()
server.shutdown()
