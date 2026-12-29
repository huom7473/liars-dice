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
    click("Try an example · Sixes (f) at least 2")
    help_button = label("Explain Sixes (f)")
    help_button.hover()
    expect(el("[role=tooltip]")).to_contain_text("wild ones")
    label("Hand property").focus()
    page.mouse.move(0, 0)
    page.keyboard.press("Tab")
    expect(el("[role=tooltip]")).to_be_visible()
    page.keyboard.press("Escape")
    expect(el("[role=tooltip]")).to_have_count(0)
    label("Enter hand").fill("12345")
    expect(el(".range-summary")).to_contain_text("Straight")
    label("Enter hand").fill("11222")
    expect(el(".snapshot b")).to_have_text("100%")
    expect(el(".snapshot small")).to_have_count(0)
    expect(label("Compare with")).to_have_value("")
    label("Compare with").select_option("random")
    expect(el(".distribution")).to_contain_text("Baseline")
    label("Compare with").select_option("")
    expect(el(".distribution")).not_to_contain_text("Baseline")
    click("Explore bids")
    expect(label("Enter hand")).to_have_value("11222")
    click("Ranges")
    label("Enter hand").fill("22334")
    expect(el(".snapshot b")).to_have_text("30.33%")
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
    def rates(expected):
        assert el(".rate b").all_text_contents() == [f"{v}%" for v in expected]

    click("Polar tight")
    rates([50, 10, 0, 0, 100, 100])
    click("Polar wide")
    rates([100, 75, 0, 0, 100, 100])
    click("Polar")
    rates([100, 25, 0, 0, 100, 100])
    page.keyboard.press("f")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowUp")
    expect(el("output")).to_have_text("4 3f")
    expect(label("Evidence face")).to_have_value("1")
    click("Linear tight")
    rates([0, 0, 25, 50, 100, 100])
    click("Linear wide")
    rates([0, 25, 50, 75, 100, 100])
    click("Linear")
    rates([0, 0, 50, 75, 100, 100])
    page.keyboard.press("ArrowUp")
    rates([0, 0, 0, 50, 75, 100])
    label("Bid count").select_option(label="9×")
    expect(page.get_by_text("Explore bids")).to_be_disabled()
    label("Bid count").select_option(label="4×")
    label("Bid face 6").click()
    expect(label("Evidence face")).to_have_value("4")
    click("Freeze rates")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("z")
    label("Bid face 2").click()
    expect(el("output")).to_have_text("3 2z")
    expect(label("Evidence face")).to_have_value("4")
    rates([0, 0, 50, 75, 100, 100])
    label("Search dice").fill("11111")
    label("Weight 11111").fill("0")
    click("Explore bids")
    counts = engine.support(engine.Bid(4,6,"f"))
    w = engine.posterior([0 if h=="11111" else [0, 0, 50, 75, 100, 100, 100][n]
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
    for width in [320,390,720,820,860,1280]:
        page.set_viewport_size({"width":width,"height":940})
        assert page.evaluate("document.body.scrollWidth") == width, width
        if width == 860:
            boxes = [el(selector).bounding_box() for selector in
                     (".hand-entry .label", ".dice", ".controls")]
            centers = [b["y"] + b["height"]/2 for b in boxes]
            assert max(centers) - min(centers) < 1
        el(".theme").click()
    click("Explore bids")
    click("Ranges")
    click("Reopen")
    bid("3 2z")
    expect(el(".score b")).to_have_text("47.41%")
    expect(label("Enter hand")).to_have_value("22334")
    # Hand classes are independent of how often each hand bids.
    click("Ranges")
    click("Reset")
    label("Bid face 6").click()
    page.keyboard.press("f")
    el(".hand-filters .presets button").first.click()
    rates([100] * 6)
    sixes = engine.support(engine.Bid(4, 6, "f"))
    polar = (sixes <= 1) | (sixes >= 4)

    def included(mask):
        expect(el(".range-summary h2")).to_have_text(f"{mask.sum()} of 246 hands")

    included(polar)
    sync = label("Update when the bid changes")
    sync.uncheck()
    label("Bid face 2").click()
    expect(sync).not_to_be_checked()
    expect(el(".preset-link")).to_contain_text("Locked to 3 6f")
    expect(label("OR conditions").get_by_label("Hand property").first).to_have_value("4")
    sync.check()
    expect(label("OR conditions").get_by_label("Hand property").first).to_have_value("0")
    label("Bid face 6").click()
    minimum = label("Minimum count", exact=True)
    label("Decrease minimum count").click()
    expect(minimum).to_have_value("1")
    expect(label("Decrease minimum count")).to_be_disabled()
    label("Increase minimum count").click()
    expect(minimum).to_have_value("2")
    face = label("Measure face", exact=True)
    face.select_option(label="5f")
    label("Increase measure face").click()
    expect(face).to_have_value("4")
    label("Decrease measure face").click()
    expect(face).to_have_value("3")
    included(polar)
    click("Add AND")
    required = label("AND conditions")
    required.get_by_label("Hand property").select_option(label="Natural ones")
    ones = engine.COUNTS[:, 10] >= 2
    included(polar & ones)
    click("Add OR")
    alternatives = label("OR conditions")
    alternatives.get_by_label("Hand property").last.select_option(label="Twos (z)")
    union = polar | (engine.support(engine.Bid(3, 2, "z")) >= 2)
    included(union & ones)
    label("Range name").fill("Saved union")
    click("Save")
    page.reload()
    click("Ranges")
    el(".preset").filter(has_text="Saved union").get_by_text("Load").click()
    included(union & ones)
    expect(alternatives.get_by_label("Filter value")).to_have_count(3)
    click("Clear filters")
    expect(el(".range-summary h2")).to_have_text("246 of 246 hands")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page())
        browser.close()
        print("Browser checks passed")
