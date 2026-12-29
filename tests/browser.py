"""Smoke test the built UI with Playwright and Chromium on localhost:3000."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import engine


def check(page):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(3500)
    page.goto("http://localhost:3000/")
    el, label = page.locator, page.get_by_label

    def click(text):
        page.get_by_text(text, exact=True).first.click()

    def bid(text):
        expect(el(".tag")).to_have_text(text)
        expect(el("output")).to_have_text(text)

    bid("6 6f")
    for key, value in [("ArrowLeft","6 5f"), ("z","6 5z"), ("ArrowRight","6 6z"),
                       ("ArrowRight","6 1"), ("ArrowRight","6 2z"), ("f","6 2f"),
                       ("ArrowDown","5 2f"), ("ArrowUp","6 2f")]:
        page.keyboard.press(key)
        bid(value)
    label("Enter hand").fill("22334")
    page.keyboard.press("ArrowLeft")
    bid("6 2f")
    el('[aria-label^="5 2f "]').click()
    click("Ranges")
    expect(el(".catalogue tbody tr")).to_have_count(246)
    click("Try an example · At least two 6f")
    click("Explore bids")
    bid("5 2f")
    expect(el(".score b")).to_have_text("30.33%")
    page.keyboard.press("z")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowDown")
    bid("3 2z")
    expect(el(".score b")).to_have_text("47.41%")
    click("Ranges")
    label("Range name").fill("Six heavy")
    page.keyboard.press("f")
    expect(label("Range name")).to_have_value("Six heavyf")
    click("Save")
    click("Reset")
    click("25% below two")
    label("Search dice").fill("11111")
    label("Weight 11111").fill("0")
    click("Explore bids")
    counts = engine.support(engine.Bid(4,6,"f"))
    w = engine.posterior([0 if h=="11111" else 25 if n<2 else 100
                          for h,n in zip(engine.HANDS,counts)])
    p=engine.probability_true("22334","3 2z",w)
    expect(el(".score b")).to_have_text(f"{p:.2%}")
    click("Ranges")
    click("Load")
    label("Filter value").fill("7")
    expect(el("[role=alert]")).to_be_visible()
    expect(page.get_by_text("Explore bids")).to_be_disabled()
    click("Reset")
    page.reload()
    click("Ranges")
    click("Load")
    for width in [320,390,720,820,1280]:
        page.set_viewport_size({"width":width,"height":940})
        assert page.evaluate("document.body.scrollWidth") == width, width
        el(".theme").click()
    click("Explore bids")
    click("Ranges")
    click("Reopen")
    bid("3 2z")
    expect(el(".score b")).to_have_text("47.41%")
    expect(label("Enter hand")).to_have_value("22334")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page())
        browser.close()
        print("Browser checks passed")
